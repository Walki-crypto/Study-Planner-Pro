/**
 * ============================================
 * StudyPlanner Pro — Main Application
 * Orchestrates all modules and handles UI
 * ============================================
 */

(function () {
    'use strict';

    // ---- State ----
    let courses = [];
    let blockedSlots = [];
    let currentSchedule = [];
    let currentGroupedSchedule = [];
    let currentTimeSlots = [];
    let editingCourseId = null;

    const STORAGE_KEY = 'studyplanner_pro_data';

    // ---- DOM References ----
    const $navBtns = document.querySelectorAll('.nav-btn');
    const $sections = document.querySelectorAll('.section');

    // Courses
    const $coursesGrid = document.getElementById('courses-grid');
    const $coursesEmpty = document.getElementById('courses-empty');
    const $btnAddCourse = document.getElementById('btn-add-course');
    const $statTotalCourses = document.getElementById('stat-total-courses');
    const $statTotalHours = document.getElementById('stat-total-hours');
    const $statPriorityHigh = document.getElementById('stat-priority-high');

    // Course Modal
    const $modalOverlay = document.getElementById('modal-overlay');
    const $modalTitle = document.getElementById('modal-title');
    const $courseForm = document.getElementById('course-form');
    const $courseId = document.getElementById('course-id');
    const $courseName = document.getElementById('course-name');
    const $courseHours = document.getElementById('course-hours');
    const $coursePriority = document.getElementById('course-priority');
    const $courseNotes = document.getElementById('course-notes');
    const $colorPicker = document.getElementById('color-picker');
    const $modalClose = document.getElementById('modal-close');
    const $btnCancelCourse = document.getElementById('btn-cancel-course');

    // Preferences
    const $prefStartTime = document.getElementById('pref-start-time');
    const $prefEndTime = document.getElementById('pref-end-time');
    const $prefBlockDuration = document.getElementById('pref-block-duration');
    const $prefBreakDuration = document.getElementById('pref-break-duration');
    const $daysToggle = document.getElementById('days-toggle');
    const $prefDistribution = document.getElementById('pref-distribution');
    const $prefMaxConsecutive = document.getElementById('pref-max-consecutive');
    const $prefAvoidSameDay = document.getElementById('pref-avoid-same-day');
    const $prefMorningPriority = document.getElementById('pref-morning-priority');

    // Blocked Slots
    const $blockedSlotsList = document.getElementById('blocked-slots-list');
    const $btnAddBlocked = document.getElementById('btn-add-blocked');
    const $modalBlockedOverlay = document.getElementById('modal-blocked-overlay');
    const $blockedForm = document.getElementById('blocked-form');
    const $modalBlockedClose = document.getElementById('modal-blocked-close');
    const $btnCancelBlocked = document.getElementById('btn-cancel-blocked');

    // Schedule
    const $scheduleGrid = document.getElementById('schedule-grid');
    const $scheduleLegend = document.getElementById('schedule-legend');
    const $btnGenerate = document.getElementById('btn-generate');
    const $btnClearSchedule = document.getElementById('btn-clear-schedule');
    const $btnExport = document.getElementById('btn-export');
    const $exportMenu = document.getElementById('export-menu');
    const $btnExportPdf = document.getElementById('btn-export-pdf');
    const $btnExportIcal = document.getElementById('btn-export-ical');
    const $generationInfo = document.getElementById('generation-info');
    const $genInfoText = document.getElementById('gen-info-text');

    // ---- Init ----
    function init() {
        loadState();
        bindEvents();
        renderCourses();
        renderBlockedSlots();
        renderScheduleGrid();
        updateStats();
    }

    // ---- Navigation ----
    function switchSection(sectionKey) {
        $navBtns.forEach(btn => {
            btn.classList.toggle('active', btn.dataset.section === sectionKey);
        });
        $sections.forEach(sec => {
            sec.classList.toggle('active', sec.id === `section-${sectionKey}`);
        });

        // If switching to schedule, rebuild the grid
        if (sectionKey === 'schedule') {
            renderScheduleGrid();
            if (currentSchedule.length > 0) {
                renderScheduleBlocks();
            }
        }
    }

    // ---- Events ----
    function bindEvents() {
        // Navigation
        $navBtns.forEach(btn => {
            btn.addEventListener('click', () => switchSection(btn.dataset.section));
        });

        // Add Course
        $btnAddCourse.addEventListener('click', () => openCourseModal());

        // Course Modal
        $modalClose.addEventListener('click', closeCourseModal);
        $btnCancelCourse.addEventListener('click', closeCourseModal);
        $modalOverlay.addEventListener('click', (e) => {
            if (e.target === $modalOverlay) closeCourseModal();
        });
        $courseForm.addEventListener('submit', handleCourseSubmit);

        // Color Picker
        $colorPicker.querySelectorAll('.color-swatch').forEach(swatch => {
            swatch.addEventListener('click', () => {
                $colorPicker.querySelectorAll('.color-swatch').forEach(s => s.classList.remove('active'));
                swatch.classList.add('active');
            });
        });

        // Preferences - Days Toggle
        $daysToggle.querySelectorAll('.day-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                btn.classList.toggle('active');
                saveState();
            });
        });

        // Blocked Slots
        $btnAddBlocked.addEventListener('click', () => openBlockedModal());
        $modalBlockedClose.addEventListener('click', closeBlockedModal);
        $btnCancelBlocked.addEventListener('click', closeBlockedModal);
        $modalBlockedOverlay.addEventListener('click', (e) => {
            if (e.target === $modalBlockedOverlay) closeBlockedModal();
        });
        $blockedForm.addEventListener('submit', handleBlockedSubmit);

        // Schedule
        $btnGenerate.addEventListener('click', handleGenerate);
        $btnClearSchedule.addEventListener('click', handleClearSchedule);

        // Export
        $btnExport.addEventListener('click', (e) => {
            e.stopPropagation();
            $exportMenu.classList.toggle('open');
        });
        document.addEventListener('click', () => {
            $exportMenu.classList.remove('open');
        });
        $btnExportPdf.addEventListener('click', () => {
            $exportMenu.classList.remove('open');
            const prefs = getPreferences();
            Exporter.exportPDF(currentGroupedSchedule, courses, prefs, currentTimeSlots);
        });
        $btnExportIcal.addEventListener('click', () => {
            $exportMenu.classList.remove('open');
            Exporter.exportICal(currentGroupedSchedule, courses);
        });

        // Save preferences on change
        [$prefStartTime, $prefEndTime, $prefBlockDuration, $prefBreakDuration,
            $prefDistribution, $prefMaxConsecutive, $prefAvoidSameDay, $prefMorningPriority
        ].forEach(el => {
            el.addEventListener('change', saveState);
        });

        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                closeCourseModal();
                closeBlockedModal();
            }
        });
    }

    // ---- Course CRUD ----
    function openCourseModal(course = null) {
        editingCourseId = course ? course.id : null;
        $modalTitle.textContent = course ? 'Editar Curso' : 'Agregar Curso';
        $courseId.value = course ? course.id : '';
        $courseName.value = course ? course.name : '';
        $courseHours.value = course ? course.hoursPerWeek : 4;
        $coursePriority.value = course ? course.priority : 'medium';
        $courseNotes.value = course ? (course.notes || '') : '';

        // Set color
        const color = course ? course.color : '#8b5cf6';
        $colorPicker.querySelectorAll('.color-swatch').forEach(s => {
            s.classList.toggle('active', s.dataset.color === color);
        });

        $modalOverlay.classList.add('open');
        setTimeout(() => $courseName.focus(), 100);
    }

    function closeCourseModal() {
        $modalOverlay.classList.remove('open');
        editingCourseId = null;
        $courseForm.reset();
    }

    function handleCourseSubmit(e) {
        e.preventDefault();

        const name = $courseName.value.trim();
        const hours = parseInt($courseHours.value);
        const priority = $coursePriority.value;
        const notes = $courseNotes.value.trim();
        const activeSwatch = $colorPicker.querySelector('.color-swatch.active');
        const color = activeSwatch ? activeSwatch.dataset.color : '#8b5cf6';

        if (!name) {
            showToast('Por favor ingresa un nombre para el curso.', 'error');
            return;
        }

        if (editingCourseId) {
            // Update existing
            const idx = courses.findIndex(c => c.id === editingCourseId);
            if (idx !== -1) {
                courses[idx] = { ...courses[idx], name, hoursPerWeek: hours, priority, color, notes };
                showToast(`Curso "${name}" actualizado.`, 'success');
            }
        } else {
            // Add new
            courses.push({
                id: generateId(),
                name,
                hoursPerWeek: hours,
                priority,
                color,
                notes
            });
            showToast(`Curso "${name}" agregado.`, 'success');
        }

        closeCourseModal();
        renderCourses();
        updateStats();
        saveState();
    }

    function deleteCourse(id) {
        const course = courses.find(c => c.id === id);
        courses = courses.filter(c => c.id !== id);
        renderCourses();
        updateStats();
        saveState();
        // Also remove from schedule
        currentSchedule = currentSchedule.filter(b => b.courseId !== id);
        currentGroupedSchedule = currentGroupedSchedule.filter(b => b.courseId !== id);
        if (document.getElementById('section-schedule').classList.contains('active')) {
            renderScheduleBlocks();
        }
        showToast(`Curso "${course?.name}" eliminado.`, 'info');
    }

    // ---- Render Courses ----
    function renderCourses() {
        if (courses.length === 0) {
            $coursesGrid.innerHTML = '';
            $coursesEmpty.classList.remove('hidden');
            $coursesGrid.style.display = 'none';
            return;
        }

        $coursesEmpty.classList.add('hidden');
        $coursesGrid.style.display = '';

        $coursesGrid.innerHTML = courses.map(course => `
            <div class="course-card" style="--course-color: ${course.color}" data-id="${course.id}">
                <div class="course-card-header">
                    <div class="course-card-color" style="background:${course.color}">
                        ${course.name.charAt(0).toUpperCase()}
                    </div>
                    <div class="course-card-actions">
                        <button class="edit-btn" title="Editar" data-id="${course.id}">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                        </button>
                        <button class="delete-btn" title="Eliminar" data-id="${course.id}">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                        </button>
                    </div>
                </div>
                <h4>${course.name}</h4>
                <div class="course-card-meta">
                    <span class="course-meta-item">
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                        ${course.hoursPerWeek}h/semana
                    </span>
                    <span class="priority-badge ${course.priority}">
                        ${course.priority === 'high' ? '🔴 Alta' : course.priority === 'medium' ? '🟡 Media' : '🟢 Baja'}
                    </span>
                </div>
                ${course.notes ? `<div class="course-card-notes">"${course.notes}"</div>` : ''}
            </div>
        `).join('');

        // Attach edit/delete events
        $coursesGrid.querySelectorAll('.edit-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const course = courses.find(c => c.id === btn.dataset.id);
                if (course) openCourseModal(course);
            });
        });

        $coursesGrid.querySelectorAll('.delete-btn').forEach(btn => {
            btn.addEventListener('click', () => deleteCourse(btn.dataset.id));
        });
    }

    // ---- Stats ----
    function updateStats() {
        $statTotalCourses.textContent = courses.length;
        const totalHours = courses.reduce((sum, c) => sum + c.hoursPerWeek, 0);
        $statTotalHours.textContent = totalHours + 'h';
        $statPriorityHigh.textContent = courses.filter(c => c.priority === 'high').length;
    }

    // ---- Blocked Slots ----
    function openBlockedModal() {
        $modalBlockedOverlay.classList.add('open');
    }

    function closeBlockedModal() {
        $modalBlockedOverlay.classList.remove('open');
        $blockedForm.reset();
    }

    function handleBlockedSubmit(e) {
        e.preventDefault();
        const label = document.getElementById('blocked-label').value.trim();
        const day = document.getElementById('blocked-day').value;
        const start = document.getElementById('blocked-start').value;
        const end = document.getElementById('blocked-end').value;

        if (!label || !start || !end) return;
        if (start >= end) {
            showToast('La hora de fin debe ser posterior a la de inicio.', 'error');
            return;
        }

        blockedSlots.push({ id: generateId(), label, day, start, end });
        renderBlockedSlots();
        closeBlockedModal();
        saveState();
        showToast(`Bloque "${label}" agregado.`, 'success');
    }

    function renderBlockedSlots() {
        if (blockedSlots.length === 0) {
            $blockedSlotsList.innerHTML = '<p style="font-size: 0.75rem; color: var(--text-muted); font-style: italic;">No hay bloques configurados</p>';
            return;
        }

        $blockedSlotsList.innerHTML = blockedSlots.map(slot => `
            <div class="blocked-slot-item" data-id="${slot.id}">
                <div class="slot-info">
                    <span class="slot-day">${Scheduler.DAY_MAP[slot.day] || slot.day}</span>
                    <span>${slot.start} - ${slot.end}</span>
                    <span>· ${slot.label}</span>
                </div>
                <button class="remove-slot" data-id="${slot.id}" title="Eliminar">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                </button>
            </div>
        `).join('');

        $blockedSlotsList.querySelectorAll('.remove-slot').forEach(btn => {
            btn.addEventListener('click', () => {
                blockedSlots = blockedSlots.filter(s => s.id !== btn.dataset.id);
                renderBlockedSlots();
                saveState();
            });
        });
    }

    // ---- Get Preferences ----
    function getPreferences() {
        const activeDays = [];
        $daysToggle.querySelectorAll('.day-btn.active').forEach(btn => {
            activeDays.push(btn.dataset.day);
        });

        return {
            startTime: $prefStartTime.value,
            endTime: $prefEndTime.value,
            blockDuration: parseInt($prefBlockDuration.value),
            breakDuration: parseInt($prefBreakDuration.value),
            activeDays,
            distribution: $prefDistribution.value,
            maxConsecutive: parseInt($prefMaxConsecutive.value),
            avoidSameDay: $prefAvoidSameDay.checked,
            morningPriority: $prefMorningPriority.checked
        };
    }

    // ---- Schedule Generation ----
    function handleGenerate() {
        if (courses.length === 0) {
            showToast('Agrega al menos un curso antes de generar el horario.', 'warning');
            switchSection('courses');
            return;
        }

        const prefs = getPreferences();
        if (prefs.activeDays.length === 0) {
            showToast('Selecciona al menos un día disponible en Preferencias.', 'warning');
            switchSection('preferences');
            return;
        }

        // Show generating animation
        const overlay = document.createElement('div');
        overlay.className = 'generating-overlay';
        overlay.innerHTML = `
            <div class="generating-spinner"></div>
            <div class="generating-text">Generando horario óptimo...</div>
        `;
        document.body.appendChild(overlay);

        // Simulate a brief delay for UX
        setTimeout(() => {
            const result = Scheduler.generateSchedule(courses, prefs, blockedSlots);

            currentSchedule = result.schedule;
            currentGroupedSchedule = result.groupedSchedule || [];
            currentTimeSlots = result.timeSlots;

            overlay.remove();

            if (result.schedule.length === 0 && !result.success) {
                showToast(result.message, 'error');
                $generationInfo.style.display = 'flex';
                $genInfoText.textContent = result.message;
                return;
            }

            renderScheduleGrid();
            renderScheduleBlocks();
            renderScheduleLegend();

            $generationInfo.style.display = 'flex';
            $genInfoText.textContent = result.message;

            saveState();
            showToast('¡Horario generado exitosamente!', 'success');
        }, 800);
    }

    function handleClearSchedule() {
        currentSchedule = [];
        currentGroupedSchedule = [];
        renderScheduleGrid();
        $generationInfo.style.display = 'none';
        $scheduleLegend.innerHTML = '';
        saveState();
        showToast('Horario limpiado.', 'info');
    }

    // ---- Render Schedule Grid ----
    function renderScheduleGrid() {
        const prefs = getPreferences();
        const timeSlots = Scheduler.generateTimeSlots(prefs.startTime, prefs.endTime, prefs.blockDuration);
        currentTimeSlots = timeSlots;
        const days = prefs.activeDays;

        if (days.length === 0 || timeSlots.length === 0) {
            $scheduleGrid.innerHTML = `
                <div style="grid-column: 1/-1; text-align:center; padding: 3rem; color: var(--text-muted);">
                    <p>Configura tus días y horarios en la sección de Preferencias.</p>
                </div>
            `;
            return;
        }

        const numCols = days.length + 1; // +1 for time column
        $scheduleGrid.style.gridTemplateColumns = `80px repeat(${days.length}, 1fr)`;

        let html = '';

        // Header row
        html += `<div class="corner-cell"></div>`;
        for (const day of days) {
            html += `<div class="day-header">${Scheduler.DAY_MAP[day]}</div>`;
        }

        // Time rows
        for (let si = 0; si < timeSlots.length; si++) {
            const slot = timeSlots[si];
            html += `<div class="time-label">${slot.start}</div>`;

            for (const day of days) {
                const isBlockedSlot = Scheduler.isBlocked(day, slot, blockedSlots);
                html += `<div class="time-slot${isBlockedSlot ? ' blocked' : ''}" 
                              data-day="${day}" 
                              data-slot-index="${si}"
                              id="slot-${day}-${si}">
                    ${isBlockedSlot ? `<span class="blocked-label">🚫</span>` : ''}
                </div>`;
            }
        }

        $scheduleGrid.innerHTML = html;
    }

    // ---- Render Schedule Blocks ----
    function renderScheduleBlocks() {
        // Clear existing blocks
        document.querySelectorAll('.schedule-block').forEach(b => b.remove());

        if (currentGroupedSchedule.length === 0) return;

        const prefs = getPreferences();

        for (const block of currentGroupedSchedule) {
            const startCell = document.getElementById(`slot-${block.day}-${block.startSlotIndex}`);
            if (!startCell) continue;

            const blockEl = document.createElement('div');
            blockEl.className = 'schedule-block';
            blockEl.style.background = block.courseColor;
            blockEl.style.height = `${block.slotCount * 48 - 4}px`; // 48px per slot minus gap
            blockEl.dataset.courseId = block.courseId;
            blockEl.dataset.day = block.day;
            blockEl.dataset.slotIndex = block.startSlotIndex;
            blockEl.setAttribute('draggable', 'true');

            blockEl.innerHTML = `
                <span class="block-name">${block.courseName}</span>
                <span class="block-time">${block.startTime} - ${block.endTime}</span>
                <button class="block-remove" title="Quitar">&times;</button>
            `;

            startCell.appendChild(blockEl);

            // Remove button handler
            blockEl.querySelector('.block-remove').addEventListener('click', (e) => {
                e.stopPropagation();
                removeScheduleBlock(block);
            });
        }

        // Initialize Drag & Drop
        DragDrop.init(currentSchedule, blockedSlots, currentTimeSlots, (updatedSchedule) => {
            currentSchedule = updatedSchedule;
            currentGroupedSchedule = Scheduler.groupConsecutiveBlocks(currentSchedule, currentTimeSlots);
            renderScheduleGrid();
            renderScheduleBlocks();
            saveState();
        });
    }

    function removeScheduleBlock(block) {
        currentSchedule = currentSchedule.filter(
            b => !(b.courseId === block.courseId && b.day === block.day &&
                b.slotIndex >= block.startSlotIndex && b.slotIndex < block.endSlotIndex)
        );
        currentGroupedSchedule = Scheduler.groupConsecutiveBlocks(currentSchedule, currentTimeSlots);
        renderScheduleGrid();
        renderScheduleBlocks();
        saveState();
        showToast('Bloque eliminado del horario.', 'info');
    }

    // ---- Schedule Legend ----
    function renderScheduleLegend() {
        if (courses.length === 0) {
            $scheduleLegend.innerHTML = '';
            return;
        }

        $scheduleLegend.innerHTML = courses.map(c => `
            <div class="legend-item">
                <div class="legend-color" style="background:${c.color}"></div>
                <span>${c.name}</span>
            </div>
        `).join('') + `
            <div class="legend-item">
                <div class="legend-color" style="background: repeating-linear-gradient(45deg, transparent, transparent 2px, rgba(239,68,68,0.3) 2px, rgba(239,68,68,0.3) 4px);"></div>
                <span>No disponible</span>
            </div>
        `;
    }

    // ---- Persistence ----
    function saveState() {
        const prefs = getPreferences();
        const state = {
            courses,
            blockedSlots,
            preferences: prefs,
            schedule: currentSchedule,
            groupedSchedule: currentGroupedSchedule
        };
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        } catch (e) {
            console.warn('Could not save state:', e);
        }
    }

    function loadState() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) return;
            const state = JSON.parse(raw);

            courses = state.courses || [];
            blockedSlots = state.blockedSlots || [];
            currentSchedule = state.schedule || [];
            currentGroupedSchedule = state.groupedSchedule || [];

            // Restore preferences
            if (state.preferences) {
                const p = state.preferences;
                $prefStartTime.value = p.startTime || '07:00';
                $prefEndTime.value = p.endTime || '21:00';
                $prefBlockDuration.value = p.blockDuration || 60;
                $prefBreakDuration.value = p.breakDuration || 10;
                $prefDistribution.value = p.distribution || 'balanced';
                $prefMaxConsecutive.value = p.maxConsecutive || 2;
                $prefAvoidSameDay.checked = p.avoidSameDay !== false;
                $prefMorningPriority.checked = p.morningPriority !== false;

                // Restore day toggles
                $daysToggle.querySelectorAll('.day-btn').forEach(btn => {
                    btn.classList.toggle('active', (p.activeDays || []).includes(btn.dataset.day));
                });
            }
        } catch (e) {
            console.warn('Could not load state:', e);
        }
    }

    // ---- Helpers ----
    function generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2, 6);
    }

    // Init on DOM ready
    document.addEventListener('DOMContentLoaded', init);
})();

// ---- Global Toast Function ----
function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;

    const icons = {
        success: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#10b981" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>',
        error: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ef4444" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>',
        warning: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" stroke-width="2.5"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
        info: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>'
    };

    toast.innerHTML = `
        <span class="toast-icon">${icons[type] || icons.info}</span>
        <span>${message}</span>
    `;

    container.appendChild(toast);

    setTimeout(() => {
        toast.style.animation = 'toastOut 0.4s ease forwards';
        setTimeout(() => toast.remove(), 400);
    }, 3500);
}
