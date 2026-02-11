/**
 * ============================================
 * StudyPlanner Pro — Drag & Drop System
 * Enables rearranging schedule blocks via drag
 * ============================================
 */

const DragDrop = (() => {
    let dragState = null;
    let scheduleData = null;
    let blockedSlots = [];
    let timeSlots = [];
    let onScheduleUpdate = null;

    /**
     * Initialize drag & drop
     */
    function init(data, blocked, slots, updateCallback) {
        scheduleData = data;
        blockedSlots = blocked;
        timeSlots = slots;
        onScheduleUpdate = updateCallback;
        attachListeners();
    }

    /**
     * Update internal data when schedule changes
     */
    function updateData(data, blocked, slots) {
        scheduleData = data;
        blockedSlots = blocked;
        timeSlots = slots;
    }

    /**
     * Attach drag event listeners to all schedule blocks
     */
    function attachListeners() {
        // Remove all old listeners by replacing blocks
        const blocks = document.querySelectorAll('.schedule-block');
        blocks.forEach(block => {
            block.setAttribute('draggable', 'true');
            block.addEventListener('dragstart', handleDragStart);
            block.addEventListener('dragend', handleDragEnd);
        });

        // Attach drop listeners to all time slots
        const slots = document.querySelectorAll('.time-slot');
        slots.forEach(slot => {
            slot.addEventListener('dragover', handleDragOver);
            slot.addEventListener('dragenter', handleDragEnter);
            slot.addEventListener('dragleave', handleDragLeave);
            slot.addEventListener('drop', handleDrop);
        });
    }

    function handleDragStart(e) {
        const block = e.target.closest('.schedule-block');
        if (!block) return;

        dragState = {
            courseId: block.dataset.courseId,
            day: block.dataset.day,
            slotIndex: parseInt(block.dataset.slotIndex),
            element: block
        };

        block.classList.add('dragging');
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', JSON.stringify(dragState));

        // Slight delay so the ghost image captures the original look
        requestAnimationFrame(() => {
            block.style.opacity = '0.4';
        });
    }

    function handleDragEnd(e) {
        const block = e.target.closest('.schedule-block');
        if (block) {
            block.classList.remove('dragging');
            block.style.opacity = '';
        }

        // Clear all highlights
        document.querySelectorAll('.time-slot').forEach(slot => {
            slot.classList.remove('drop-target', 'drop-invalid');
        });

        dragState = null;
    }

    function handleDragOver(e) {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
    }

    function handleDragEnter(e) {
        e.preventDefault();
        const slot = e.target.closest('.time-slot');
        if (!slot || !dragState) return;

        const day = slot.dataset.day;
        const slotIndex = parseInt(slot.dataset.slotIndex);

        // Check if move is valid
        const canMove = Scheduler.canMoveBlock(
            scheduleData,
            scheduleData.find(b => b.day === dragState.day && b.slotIndex === dragState.slotIndex),
            day,
            slotIndex,
            blockedSlots,
            timeSlots
        );

        // Also allow dropping on the same position
        const isSame = day === dragState.day && slotIndex === dragState.slotIndex;

        slot.classList.remove('drop-target', 'drop-invalid');
        if (canMove || isSame) {
            slot.classList.add('drop-target');
        } else {
            slot.classList.add('drop-invalid');
        }
    }

    function handleDragLeave(e) {
        const slot = e.target.closest('.time-slot');
        if (slot) {
            slot.classList.remove('drop-target', 'drop-invalid');
        }
    }

    function handleDrop(e) {
        e.preventDefault();
        const slot = e.target.closest('.time-slot');
        if (!slot || !dragState) return;

        slot.classList.remove('drop-target', 'drop-invalid');

        const newDay = slot.dataset.day;
        const newSlotIndex = parseInt(slot.dataset.slotIndex);

        // Don't do anything if dropped on same position
        if (newDay === dragState.day && newSlotIndex === dragState.slotIndex) return;

        // Find the block in schedule data
        const blockIndex = scheduleData.findIndex(
            b => b.day === dragState.day && b.slotIndex === dragState.slotIndex
        );

        if (blockIndex === -1) return;

        // Validate move
        const canMove = Scheduler.canMoveBlock(
            scheduleData,
            scheduleData[blockIndex],
            newDay,
            newSlotIndex,
            blockedSlots,
            timeSlots
        );

        if (!canMove) {
            showToast('No se puede mover aquí: conflicto o bloque no disponible.', 'error');
            return;
        }

        // Update schedule data
        const block = scheduleData[blockIndex];
        block.day = newDay;
        block.slotIndex = newSlotIndex;
        block.timeSlot = timeSlots[newSlotIndex];

        // Callback to re-render
        if (onScheduleUpdate) {
            onScheduleUpdate(scheduleData);
        }

        showToast('Bloque movido exitosamente.', 'success');
    }

    /**
     * Destroy all event listeners
     */
    function destroy() {
        const blocks = document.querySelectorAll('.schedule-block');
        blocks.forEach(block => {
            block.removeEventListener('dragstart', handleDragStart);
            block.removeEventListener('dragend', handleDragEnd);
        });

        const slots = document.querySelectorAll('.time-slot');
        slots.forEach(slot => {
            slot.removeEventListener('dragover', handleDragOver);
            slot.removeEventListener('dragenter', handleDragEnter);
            slot.removeEventListener('dragleave', handleDragLeave);
            slot.removeEventListener('drop', handleDrop);
        });

        dragState = null;
    }

    return { init, updateData, attachListeners, destroy };
})();
