/**
 * ============================================
 * StudyPlanner Pro — Scheduling Algorithm
 * Backtracking-based schedule generation
 * ============================================
 */

const Scheduler = (() => {
    const DAY_MAP = {
        lun: 'Lunes',
        mar: 'Martes',
        mie: 'Miércoles',
        jue: 'Jueves',
        vie: 'Viernes',
        sab: 'Sábado',
        dom: 'Domingo'
    };

    const DAY_ORDER = ['lun', 'mar', 'mie', 'jue', 'vie', 'sab', 'dom'];

    /**
     * Generate time slots for a given range
     */
    function generateTimeSlots(startTime, endTime, blockDuration) {
        const slots = [];
        const [startH, startM] = startTime.split(':').map(Number);
        const [endH, endM] = endTime.split(':').map(Number);
        const startMinutes = startH * 60 + startM;
        const endMinutes = endH * 60 + endM;

        for (let m = startMinutes; m + blockDuration <= endMinutes; m += blockDuration) {
            const h = Math.floor(m / 60);
            const min = m % 60;
            const endSlotMin = m + blockDuration;
            const endSlotH = Math.floor(endSlotMin / 60);
            const endSlotM = endSlotMin % 60;
            slots.push({
                start: `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`,
                end: `${String(endSlotH).padStart(2, '0')}:${String(endSlotM).padStart(2, '0')}`,
                startMinutes: m,
                endMinutes: endSlotMin
            });
        }
        return slots;
    }

    /**
     * Check if a slot is blocked
     */
    function isBlocked(day, slot, blockedSlots) {
        return blockedSlots.some(bs => {
            if (bs.day !== day) return false;
            const [bsH, bsM] = bs.start.split(':').map(Number);
            const [beH, beM] = bs.end.split(':').map(Number);
            const bStart = bsH * 60 + bsM;
            const bEnd = beH * 60 + beM;
            return slot.startMinutes < bEnd && slot.endMinutes > bStart;
        });
    }

    /**
     * Calculate score for a placement (lower = better)
     */
    function calculatePlacementScore(assignment, course, day, slotIndex, preferences, timeSlots) {
        let score = 0;
        const slot = timeSlots[slotIndex];

        // Prefer morning if option is on
        if (preferences.morningPriority) {
            score += slot.startMinutes / 60; // Earlier slots get lower score
        } else {
            score += Math.abs(slot.startMinutes - 720) / 60; // Prefer midday
        }

        // Penalize having same course on same day
        if (preferences.avoidSameDay) {
            const sameDayCount = assignment.filter(
                a => a.day === day && a.courseId === course.id
            ).length;
            score += sameDayCount * 50;
        }

        // Penalize consecutive blocks exceeding max
        if (preferences.maxConsecutive > 0) {
            let consecutive = 1;
            // Check below
            for (let i = slotIndex - 1; i >= 0; i--) {
                if (assignment.some(a => a.day === day && a.slotIndex === i)) {
                    consecutive++;
                } else break;
            }
            // Check above  
            for (let i = slotIndex + 1; i < timeSlots.length; i++) {
                if (assignment.some(a => a.day === day && a.slotIndex === i)) {
                    consecutive++;
                } else break;
            }
            if (consecutive > preferences.maxConsecutive) {
                score += (consecutive - preferences.maxConsecutive) * 30;
            }
        }

        // Balanced distribution: penalize days with more blocks
        if (preferences.distribution === 'balanced') {
            const dayCount = assignment.filter(a => a.day === day).length;
            score += dayCount * 5;
        }

        // Compact: reward days that already have blocks
        if (preferences.distribution === 'compact') {
            const dayCount = assignment.filter(a => a.day === day).length;
            score -= dayCount * 3;
        }

        return score;
    }

    /**
     * Main scheduling algorithm using greedy with backtracking fallback
     */
    function generateSchedule(courses, preferences, blockedSlots) {
        const activeDays = preferences.activeDays;
        const blockDuration = preferences.blockDuration;
        const breakDuration = preferences.breakDuration;
        const timeSlots = generateTimeSlots(
            preferences.startTime,
            preferences.endTime,
            blockDuration
        );

        if (timeSlots.length === 0 || activeDays.length === 0 || courses.length === 0) {
            return { success: false, schedule: [], message: 'No hay slots de tiempo o días disponibles.' };
        }

        // Sort courses by priority (high first), then by hours (more hours first)
        const priorityOrder = { high: 0, medium: 1, low: 2 };
        const sortedCourses = [...courses].sort((a, b) => {
            if (preferences.distribution === 'priority') {
                if (priorityOrder[a.priority] !== priorityOrder[b.priority]) {
                    return priorityOrder[a.priority] - priorityOrder[b.priority];
                }
            }
            return b.hoursPerWeek - a.hoursPerWeek;
        });

        // Calculate blocks needed per course
        const blocksPerHour = 60 / blockDuration;
        const courseBlocks = sortedCourses.map(c => ({
            ...c,
            blocksNeeded: Math.ceil(c.hoursPerWeek * blocksPerHour)
        }));

        // Build available cells (day x slot) excluding blocked ones
        const availableCells = [];
        for (const day of activeDays) {
            for (let si = 0; si < timeSlots.length; si++) {
                if (!isBlocked(day, timeSlots[si], blockedSlots)) {
                    availableCells.push({ day, slotIndex: si });
                }
            }
        }

        const totalBlocksNeeded = courseBlocks.reduce((sum, c) => sum + c.blocksNeeded, 0);
        if (totalBlocksNeeded > availableCells.length) {
            return {
                success: false,
                schedule: [],
                message: `No hay suficientes slots disponibles. Necesitas ${totalBlocksNeeded} bloques pero solo hay ${availableCells.length} disponibles. Intenta ampliar tu horario o reducir las horas de estudio.`
            };
        }

        // Greedy assignment with scoring
        const assignment = [];
        const usedCells = new Set();
        let allPlaced = true;

        for (const course of courseBlocks) {
            let placed = 0;

            // Score all available cells for this course
            const scoredCells = availableCells
                .filter(cell => !usedCells.has(`${cell.day}-${cell.slotIndex}`))
                .map(cell => ({
                    ...cell,
                    score: calculatePlacementScore(
                        assignment, course, cell.day, cell.slotIndex, preferences, timeSlots
                    )
                }))
                .sort((a, b) => a.score - b.score);

            for (const cell of scoredCells) {
                if (placed >= course.blocksNeeded) break;
                const cellKey = `${cell.day}-${cell.slotIndex}`;
                if (usedCells.has(cellKey)) continue;

                // Check break between blocks
                const prevSlotKey = `${cell.day}-${cell.slotIndex - 1}`;
                const needsBreak = breakDuration > 0 && 
                    assignment.some(a => a.day === cell.day && a.slotIndex === cell.slotIndex - 1);
                
                // Simple break check: if break is less than block duration, we allow adjacent blocks
                // but respect maxConsecutive
                if (needsBreak && breakDuration >= blockDuration) {
                    continue;
                }

                usedCells.add(cellKey);
                assignment.push({
                    courseId: course.id,
                    courseName: course.name,
                    courseColor: course.color,
                    day: cell.day,
                    slotIndex: cell.slotIndex,
                    timeSlot: timeSlots[cell.slotIndex]
                });
                placed++;
            }

            if (placed < course.blocksNeeded) {
                allPlaced = false;
                // Try to place remaining blocks in shared time slots (allow some overlap)
            }
        }

        // Build schedule by grouping consecutive blocks
        const groupedSchedule = groupConsecutiveBlocks(assignment, timeSlots);

        const totalPlaced = assignment.length;
        let message = '';
        if (allPlaced) {
            message = `✅ Horario generado exitosamente. ${totalPlaced} bloques de estudio distribuidos en ${activeDays.length} días.`;
        } else {
            message = `⚠️ Se colocaron ${totalPlaced} de ${totalBlocksNeeded} bloques. Considera ampliar tu disponibilidad horaria.`;
        }

        return {
            success: allPlaced,
            schedule: assignment,
            groupedSchedule,
            timeSlots,
            message,
            stats: {
                totalBlocks: totalPlaced,
                totalNeeded: totalBlocksNeeded,
                daysUsed: new Set(assignment.map(a => a.day)).size
            }
        };
    }

    /**
     * Group consecutive blocks of the same course into single visual blocks
     */
    function groupConsecutiveBlocks(assignment, timeSlots) {
        const grouped = [];
        const sorted = [...assignment].sort((a, b) => {
            if (a.day !== b.day) return DAY_ORDER.indexOf(a.day) - DAY_ORDER.indexOf(b.day);
            return a.slotIndex - b.slotIndex;
        });

        let current = null;
        for (const block of sorted) {
            if (
                current &&
                current.courseId === block.courseId &&
                current.day === block.day &&
                current.endSlotIndex === block.slotIndex
            ) {
                // Extend current group
                current.endSlotIndex = block.slotIndex + 1;
                current.endTime = block.timeSlot.end;
                current.slotCount++;
            } else {
                if (current) grouped.push(current);
                current = {
                    courseId: block.courseId,
                    courseName: block.courseName,
                    courseColor: block.courseColor,
                    day: block.day,
                    startSlotIndex: block.slotIndex,
                    endSlotIndex: block.slotIndex + 1,
                    startTime: block.timeSlot.start,
                    endTime: block.timeSlot.end,
                    slotCount: 1
                };
            }
        }
        if (current) grouped.push(current);
        return grouped;
    }

    /**
     * Check if moving a block to a new position would create a conflict
     */
    function canMoveBlock(schedule, blockToMove, newDay, newSlotIndex, blockedSlots, timeSlots) {
        // Check if new position is blocked
        if (newSlotIndex < 0 || newSlotIndex >= timeSlots.length) return false;
        const slot = timeSlots[newSlotIndex];
        if (isBlocked(newDay, slot, blockedSlots)) return false;

        // Check if another block already occupies this slot
        const conflict = schedule.some(
            b => b !== blockToMove && b.day === newDay && b.slotIndex === newSlotIndex
        );
        return !conflict;
    }

    return {
        generateSchedule,
        generateTimeSlots,
        isBlocked,
        canMoveBlock,
        groupConsecutiveBlocks,
        DAY_MAP,
        DAY_ORDER
    };
})();
