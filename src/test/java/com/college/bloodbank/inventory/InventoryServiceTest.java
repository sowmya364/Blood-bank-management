package com.college.bloodbank.inventory;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.college.bloodbank.bloodgroup.BloodGroup;

@ExtendWith(MockitoExtension.class)
class InventoryServiceTest {

    @Mock
    private BloodInventoryRepository repository;

    @InjectMocks
    private InventoryService service;

    private BloodInventory item(int units) {
        BloodGroup group = new BloodGroup("O+");
        group.setName("O Positive");
        BloodInventory inventory = new BloodInventory();
        inventory.setBloodGroup(group);
        inventory.setUnitsAvailable(units);
        return inventory;
    }

    @Test
    void deductIfAvailable_whenEnoughStock_decrementsAndSaves() {
        when(repository.findForUpdate("O+")).thenReturn(Optional.of(item(10)));
        when(repository.save(any(BloodInventory.class))).thenAnswer(invocation -> invocation.getArgument(0));

        assertTrue(service.deductIfAvailable("O+", 3));

        verify(repository).save(any(BloodInventory.class));
    }

    @Test
    void deductIfAvailable_whenInsufficientStock_doesNotSave() {
        when(repository.findForUpdate("O+")).thenReturn(Optional.of(item(2)));

        assertFalse(service.deductIfAvailable("O+", 5));

        verify(repository, never()).save(any(BloodInventory.class));
    }

    @Test
    void addUnits_incrementsStock() {
        when(repository.findForUpdate("O+")).thenReturn(Optional.of(item(4)));
        when(repository.save(any(BloodInventory.class))).thenAnswer(invocation -> invocation.getArgument(0));

        service.addUnits("O+", 6);

        ArgumentCaptor<BloodInventory> captor = ArgumentCaptor.forClass(BloodInventory.class);
        verify(repository).save(captor.capture());
        assertEquals(10, captor.getValue().getUnitsAvailable());
    }
}
