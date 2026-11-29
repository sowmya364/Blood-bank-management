# End-to-end API smoke test. Credentials are read from environment variables only.
$ErrorActionPreference = 'Stop'
$base = 'http://localhost:8080'

function New-ApiSession {
    $session = New-Object Microsoft.PowerShell.Commands.WebRequestSession
    $response = Invoke-WebRequest -Uri "$base/api/auth/csrf" -WebSession $session -UseBasicParsing
    $token = ($response.Content | ConvertFrom-Json).token
    $session | Add-Member -NotePropertyName CsrfToken -NotePropertyValue $token -Force
    return $session
}

function Invoke-Api($method, $path, $session, $body = $null) {
    $headers = @{ Accept = 'application/json' }
    $params = @{ Uri = "$base$path"; Method = $method; WebSession = $session; Headers = $headers; UseBasicParsing = $true }
    if ($null -ne $body) {
        $headers['Content-Type'] = 'application/json'
        $headers['X-XSRF-TOKEN'] = $session.CsrfToken
        $params['Body'] = ($body | ConvertTo-Json -Depth 6 -Compress)
    }
    try {
        $response = Invoke-WebRequest @params
        if ($response.Content) { return ($response.Content | ConvertFrom-Json) }
        return $null
    } catch {
        $status = [int]$_.Exception.Response.StatusCode
        $message = $_.ErrorDetails.Message
        throw "$method $path failed ($status): $message"
    }
}

function Assert-Equal($expected, $actual, $label) {
    if ("$expected" -ne "$actual") { throw "ASSERT FAILED - $label : expected $expected, got $actual" }
    Write-Host "PASS: $label"
}

$suffix = Get-Date -Format 'HHmmss'
$donorEmail = "donor$suffix@example.com"
$hospitalEmail = "hospital$suffix@example.com"
$adminEmail = if ($env:ADMIN_EMAIL) { $env:ADMIN_EMAIL } else { 'admin@bloodbank.local' }
$adminPassword = $env:ADMIN_PASSWORD
if (-not $adminPassword) { throw 'ADMIN_PASSWORD environment variable is required' }
$testPassword = 'T' + [guid]::NewGuid().ToString('N').Substring(0, 16) + '@1'

# Admin login
$admin = New-ApiSession
Invoke-Api POST '/api/auth/login' $admin @{ email = $adminEmail; password = $adminPassword } | Out-Null
Invoke-Api GET '/api/auth/me' $admin | Out-Null
$dashboard = Invoke-Api GET '/api/admin/dashboard' $admin
Write-Host "Admin dashboard: donors=$($dashboard.totalDonors), hospitals=$($dashboard.totalHospitals), units=$($dashboard.totalBloodUnits)"

# Donor registration + actions
$public = New-ApiSession
Invoke-Api POST '/api/auth/register/donor' $public @{
    email = $donorEmail; password = $testPassword; fullName = 'Test Donor'; phone = '9876543210'
    address = 'College Hostel'; city = 'Pune'; bloodGroup = 'O+'; dateOfBirth = '2004-05-20'
} | Out-Null

$donor = New-ApiSession
Invoke-Api POST '/api/auth/login' $donor @{ email = $donorEmail; password = $testPassword } | Out-Null
Invoke-Api GET '/api/donor/profile' $donor | Out-Null
Invoke-Api PUT '/api/donor/profile' $donor @{
    fullName = 'Test Donor Updated'; phone = '9876543210'; address = 'College Hostel'
    city = 'Pune'; bloodGroup = 'O+'; dateOfBirth = '2004-05-20'
} | Out-Null
Invoke-Api POST '/api/donor/availability' $donor @{ available = $true } | Out-Null
$donation = Invoke-Api POST '/api/donor/donations' $donor @{
    bloodGroup = 'O+'; units = 5; donationDate = (Get-Date -Format 'yyyy-MM-dd'); notes = 'Smoke test'
}
Assert-Equal 'PENDING' $donation.status 'Donation submitted as PENDING'

# Admin approves donation -> stock increases
$before = (Invoke-Api GET '/api/admin/inventory' $admin | Where-Object { $_.bloodGroup -eq 'O+' }).unitsAvailable
$approvedDonation = Invoke-Api POST "/api/admin/donations/$($donation.id)/decision" $admin @{ status = 'APPROVED'; notes = 'Verified' }
Assert-Equal 'APPROVED' $approvedDonation.status 'Donation approved by admin'
$after = (Invoke-Api GET '/api/admin/inventory' $admin | Where-Object { $_.bloodGroup -eq 'O+' }).unitsAvailable
Assert-Equal ($before + 5) $after 'Inventory increased by donated units'

# Hospital registration + request
Invoke-Api POST '/api/auth/register/hospital' $public @{
    email = $hospitalEmail; password = $testPassword; name = "Test Hospital $suffix"
    licenseNumber = "LIC$suffix"; address = 'Main Road'; city = 'Pune'
    contactPerson = 'Dr Test'; phone = '9123456789'
} | Out-Null

$hospital = New-ApiSession
Invoke-Api POST '/api/auth/login' $hospital @{ email = $hospitalEmail; password = $testPassword } | Out-Null
Invoke-Api GET '/api/hospital/inventory' $hospital | Out-Null
$encodedGroup = [uri]::EscapeDataString('O+')
$stock = (Invoke-Api GET "/api/hospital/inventory?bloodGroup=$encodedGroup" $hospital)[0]
Assert-Equal 'O+' $stock.bloodGroup 'Hospital blood search filtered correctly'
$request = Invoke-Api POST '/api/hospital/requests' $hospital @{ bloodGroup = 'O+'; units = 2; urgency = 'URGENT' }
Assert-Equal 'PENDING' $request.status 'Blood request submitted as PENDING'

# Admin approves request -> stock decreases
$approvedRequest = Invoke-Api POST "/api/admin/requests/$($request.id)/decision" $admin @{ status = 'APPROVED'; remarks = 'Approved in smoke test' }
Assert-Equal 'APPROVED' $approvedRequest.status 'Request approved by admin'
$afterRequest = (Invoke-Api GET '/api/admin/inventory' $admin | Where-Object { $_.bloodGroup -eq 'O+' }).unitsAvailable
Assert-Equal ($after - 2) $afterRequest 'Inventory decreased by requested units'

# Role-based access check
try {
    Invoke-Api GET '/api/admin/dashboard' $donor
    throw 'ASSERT FAILED - donor should not access admin API'
} catch {
    if ($_ -match '403') { Write-Host 'PASS: donor blocked from admin API (403)' } else { throw }
}

Write-Host "`nALL SMOKE TESTS PASSED"
