# Negative / boundary tests for the Blood Bank API. No credentials are stored in this file.
$ErrorActionPreference = 'Stop'
$base = 'http://localhost:8080'

function New-ApiSession {
    $session = New-Object Microsoft.PowerShell.Commands.WebRequestSession
    $response = Invoke-WebRequest -Uri "$base/api/auth/csrf" -WebSession $session -UseBasicParsing
    $token = ($response.Content | ConvertFrom-Json).token
    $session | Add-Member -NotePropertyName CsrfToken -NotePropertyValue $token -Force
    return $session
}

function Invoke-Api($method, $path, $session, $body = $null, [switch]$SkipCsrf) {
    $headers = @{ Accept = 'application/json' }
    $params = @{ Uri = "$base$path"; Method = $method; WebSession = $session; Headers = $headers; UseBasicParsing = $true }
    if ($null -ne $body) {
        $headers['Content-Type'] = 'application/json'
        if (-not $SkipCsrf) { $headers['X-XSRF-TOKEN'] = $session.CsrfToken }
        $params['Body'] = ($body | ConvertTo-Json -Depth 6 -Compress)
    }
    try {
        $response = Invoke-WebRequest @params
        $content = $response.Content
        if ($content) { try { $content = $content | ConvertFrom-Json } catch { } }
        return @{ Status = [int]$response.StatusCode; Body = $content }
    } catch {
        $status = if ($_.Exception.Response) { [int]$_.Exception.Response.StatusCode } else { 0 }
        return @{ Status = $status; Body = $_.ErrorDetails.Message }
    }
}

function Assert-Status($expected, $result, $label) {
    if ($result.Status -ne $expected) {
        throw "FAIL: $label - expected HTTP $expected, got $($result.Status). Body: $($result.Body | ConvertTo-Json -Compress -Depth 5)"
    }
    Write-Host "PASS: $label (HTTP $expected)"
}

function Assert-Equal($expected, $actual, $label) {
    if ("$expected" -ne "$actual") { throw "FAIL: $label - expected $expected, got $actual" }
    Write-Host "PASS: $label"
}

$suffix = Get-Date -Format 'HHmmss'
$donorEmail = "negdonor$suffix@example.com"
$hospitalEmail = "neghospital$suffix@example.com"
$adminEmail = if ($env:ADMIN_EMAIL) { $env:ADMIN_EMAIL } else { 'admin@bloodbank.local' }
$adminPassword = $env:ADMIN_PASSWORD
if (-not $adminPassword) { throw 'ADMIN_PASSWORD environment variable is required' }
$testPassword = 'T' + [guid]::NewGuid().ToString('N').Substring(0, 16) + '@1'

$public = New-ApiSession
$groups = (Invoke-Api GET '/api/public/blood-groups' $public).Body
Assert-Equal 8 $groups.Count 'All 8 blood groups are stored (AB+ and AB- included)'
if (-not ($groups.code -contains 'AB+') -or -not ($groups.code -contains 'AB-')) {
    throw 'FAIL: AB+ / AB- missing from blood groups'
}
Write-Host 'PASS: AB+ and AB- present'

# Registration validation
$donorBody = @{
    email = $donorEmail; password = $testPassword; fullName = 'Negative Test Donor'; phone = '9000000001'
    address = 'Test Address'; city = 'Pune'; bloodGroup = 'AB+'; dateOfBirth = '2004-01-01'
}
Assert-Status 200 (Invoke-Api POST '/api/auth/register/donor' $public $donorBody) 'Donor registration with AB+'
Assert-Status 409 (Invoke-Api POST '/api/auth/register/donor' $public $donorBody) 'Duplicate email rejected with 409'
$invalid = @{
    email = "bad$suffix@example.com"; password = $testPassword; fullName = 'Bad Group'; phone = '9000000002'
    address = 'Test Address'; city = 'Pune'; bloodGroup = 'XX+'; dateOfBirth = $null
}
Assert-Status 400 (Invoke-Api POST '/api/auth/register/donor' $public $invalid) 'Invalid blood group rejected with 400'

$hospitalBody = @{
    email = $hospitalEmail; password = $testPassword; name = "Negative Test Hospital $suffix"
    licenseNumber = "NEG$suffix"; address = 'Main Road'; city = 'Pune'
    contactPerson = 'Dr Negative'; phone = '9000000003'
}
Assert-Status 200 (Invoke-Api POST '/api/auth/register/hospital' $public $hospitalBody) 'Hospital registration'

$admin = New-ApiSession
Assert-Status 200 (Invoke-Api POST '/api/auth/login' $admin @{ email = $adminEmail; password = $adminPassword }) 'Admin login'
$donor = New-ApiSession
Assert-Status 200 (Invoke-Api POST '/api/auth/login' $donor @{ email = $donorEmail; password = $testPassword }) 'Donor login'
$hospital = New-ApiSession
Assert-Status 200 (Invoke-Api POST '/api/auth/login' $hospital @{ email = $hospitalEmail; password = $testPassword }) 'Hospital login'

# Authentication and CSRF
$wrong = New-ApiSession
Assert-Status 401 (Invoke-Api POST '/api/auth/login' $wrong @{ email = $adminEmail; password = 'WrongPassword1' }) 'Wrong password returns 401'
$noCsrf = New-ApiSession
Assert-Status 403 (Invoke-Api POST '/api/auth/login' $noCsrf @{ email = $adminEmail; password = $adminPassword } -SkipCsrf) 'POST without CSRF token returns 403'

# Role-based restrictions
Assert-Status 403 (Invoke-Api GET '/api/admin/dashboard' $donor) 'Donor blocked from admin API'
Assert-Status 403 (Invoke-Api GET '/api/donor/profile' $hospital) 'Hospital blocked from donor API'
Assert-Status 401 (Invoke-Api GET '/api/hospital/profile' $public) 'Anonymous blocked from hospital API'

# Input validation
Assert-Status 400 (Invoke-Api POST '/api/hospital/requests' $hospital @{ bloodGroup = 'AB+'; units = 0; urgency = 'NORMAL' }) 'Zero units rejected with 400'
Assert-Status 400 (Invoke-Api POST '/api/hospital/requests' $hospital @{ bloodGroup = 'Z+'; units = 1; urgency = 'NORMAL' }) 'Invalid request blood group rejected with 400'

# Double approval protection
$donation = (Invoke-Api POST '/api/donor/donations' $donor @{
    bloodGroup = 'AB+'; units = 2; donationDate = (Get-Date -Format 'yyyy-MM-dd'); notes = 'Negative test'
}).Body
Assert-Equal 'PENDING' $donation.status 'Donation starts PENDING'
Assert-Status 200 (Invoke-Api POST "/api/admin/donations/$($donation.id)/decision" $admin @{ status = 'APPROVED'; notes = 'Verified' }) 'Donation approved'
Assert-Status 400 (Invoke-Api POST "/api/admin/donations/$($donation.id)/decision" $admin @{ status = 'REJECTED'; notes = 'Again' }) 'Second donation decision rejected with 400'

# Rejection with remarks, visible to hospital
$request = (Invoke-Api POST '/api/hospital/requests' $hospital @{ bloodGroup = 'AB+'; units = 1; urgency = 'URGENT' }).Body
Assert-Equal 'PENDING' $request.status 'Request starts PENDING'
$rejected = (Invoke-Api POST "/api/admin/requests/$($request.id)/decision" $admin @{ status = 'REJECTED'; remarks = 'Stock reserved for emergency' }).Body
Assert-Equal 'REJECTED' $rejected.status 'Request rejected by admin'
Assert-Status 400 (Invoke-Api POST "/api/admin/requests/$($request.id)/decision" $admin @{ status = 'APPROVED'; remarks = $null }) 'Second request decision rejected with 400'
$myRequests = (Invoke-Api GET '/api/hospital/requests' $hospital).Body
$tracked = $myRequests | Where-Object { $_.id -eq $request.id } | Select-Object -First 1
Assert-Equal 'Stock reserved for emergency' $tracked.remarks 'Hospital sees rejection remarks'

# Insufficient stock auto-rejection
$encodedAb = [uri]::EscapeDataString('AB+')
Assert-Status 200 (Invoke-Api PUT "/api/admin/inventory/$encodedAb" $admin @{ units = 0 }) 'Admin sets AB+ stock to zero'
$bigRequest = (Invoke-Api POST '/api/hospital/requests' $hospital @{ bloodGroup = 'AB+'; units = 5; urgency = 'NORMAL' }).Body
$autoRejected = (Invoke-Api POST "/api/admin/requests/$($bigRequest.id)/decision" $admin @{ status = 'APPROVED'; remarks = $null }).Body
Assert-Equal 'REJECTED' $autoRejected.status 'Insufficient stock auto-rejects approval'
Assert-Equal 'Rejected automatically: insufficient stock' $autoRejected.remarks 'Auto-rejection reason recorded'

Write-Host "`nALL NEGATIVE TESTS PASSED"
