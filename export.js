/**
 * ============================================
 * StudyPlanner Pro — Export Module
 * Export schedule to PDF and iCal (.ics)
 * ============================================
 */

const Exporter = (() => {

    /**
     * Export schedule as PDF using browser's print functionality
     * With a beautifully styled printable view
     */
    function exportPDF(groupedSchedule, courses, preferences, timeSlots) {
        if (!groupedSchedule || groupedSchedule.length === 0) {
            showToast('No hay horario para exportar.', 'warning');
            return;
        }

        const activeDays = preferences.activeDays;
        const dayNames = Scheduler.DAY_MAP;

        // Build a styled HTML document for printing
        let html = `
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="UTF-8">
            <title>Mi Horario de Estudio — StudyPlanner Pro</title>
            <style>
                @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
                
                * { margin: 0; padding: 0; box-sizing: border-box; }
                
                body {
                    font-family: 'Inter', sans-serif;
                    padding: 30px;
                    color: #1a1a2e;
                    background: white;
                }
                
                .pdf-header {
                    text-align: center;
                    margin-bottom: 24px;
                    padding-bottom: 16px;
                    border-bottom: 3px solid #8b5cf6;
                }
                
                .pdf-header h1 {
                    font-size: 24px;
                    font-weight: 800;
                    color: #1a1a2e;
                    margin-bottom: 4px;
                }
                
                .pdf-header p {
                    font-size: 12px;
                    color: #666;
                }
                
                .pdf-legend {
                    display: flex;
                    gap: 16px;
                    flex-wrap: wrap;
                    margin-bottom: 16px;
                    padding: 8px 12px;
                    background: #f8f9fa;
                    border-radius: 8px;
                }
                
                .pdf-legend-item {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    font-size: 11px;
                    font-weight: 500;
                }
                
                .pdf-legend-color {
                    width: 12px;
                    height: 12px;
                    border-radius: 3px;
                }
                
                table {
                    width: 100%;
                    border-collapse: collapse;
                    font-size: 11px;
                }
                
                th {
                    background: #8b5cf6;
                    color: white;
                    padding: 8px 6px;
                    font-weight: 700;
                    text-align: center;
                    font-size: 11px;
                }
                
                th:first-child {
                    width: 70px;
                    background: #7c3aed;
                }
                
                td {
                    border: 1px solid #e5e7eb;
                    padding: 4px;
                    height: 36px;
                    vertical-align: top;
                    position: relative;
                }
                
                td.time-col {
                    font-weight: 600;
                    color: #6b7280;
                    text-align: right;
                    padding-right: 8px;
                    background: #fafafa;
                    font-size: 10px;
                    width: 70px;
                }
                
                .pdf-block {
                    padding: 4px 6px;
                    border-radius: 4px;
                    color: white;
                    font-weight: 600;
                    font-size: 10px;
                    line-height: 1.3;
                }
                
                .pdf-footer {
                    margin-top: 20px;
                    text-align: center;
                    font-size: 10px;
                    color: #9ca3af;
                    padding-top: 12px;
                    border-top: 1px solid #e5e7eb;
                }
                
                @media print {
                    body { padding: 15px; }
                    @page { margin: 10mm; }
                }
            </style>
        </head>
        <body>
            <div class="pdf-header">
                <h1>📚 Mi Horario de Estudio</h1>
                <p>Generado con StudyPlanner Pro — ${new Date().toLocaleDateString('es-ES', {
            weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
        })}</p>
            </div>

            <div class="pdf-legend">
                ${courses.map(c => `
                    <div class="pdf-legend-item">
                        <div class="pdf-legend-color" style="background:${c.color}"></div>
                        <span>${c.name} (${c.hoursPerWeek}h/sem)</span>
                    </div>
                `).join('')}
            </div>

            <table>
                <thead>
                    <tr>
                        <th>Hora</th>
                        ${activeDays.map(d => `<th>${dayNames[d]}</th>`).join('')}
                    </tr>
                </thead>
                <tbody>
        `;

        // Build table body
        for (let si = 0; si < timeSlots.length; si++) {
            const slot = timeSlots[si];
            html += `<tr><td class="time-col">${slot.start}</td>`;

            for (const day of activeDays) {
                const block = groupedSchedule.find(
                    b => b.day === day && si >= b.startSlotIndex && si < b.endSlotIndex
                );

                if (block && si === block.startSlotIndex) {
                    const rowspan = block.endSlotIndex - block.startSlotIndex;
                    html += `<td rowspan="${rowspan}">
                        <div class="pdf-block" style="background:${block.courseColor}; height:100%;">
                            ${block.courseName}<br>
                            <span style="font-weight:400; font-size:9px;">${block.startTime} - ${block.endTime}</span>
                        </div>
                    </td>`;
                } else if (!block || si !== block.startSlotIndex) {
                    // Check if this cell is part of a rowspan
                    const partOfBlock = groupedSchedule.find(
                        b => b.day === day && si > b.startSlotIndex && si < b.endSlotIndex
                    );
                    if (!partOfBlock) {
                        html += `<td></td>`;
                    }
                }
            }
            html += `</tr>`;
        }

        html += `
                </tbody>
            </table>
            <div class="pdf-footer">
                <p>StudyPlanner Pro — Tu herramienta de organización académica</p>
            </div>
        </body>
        </html>`;

        // Open in new window and print
        const printWindow = window.open('', '_blank', 'width=900,height=700');
        printWindow.document.write(html);
        printWindow.document.close();

        printWindow.onload = () => {
            setTimeout(() => {
                printWindow.print();
            }, 500);
        };

        showToast('PDF generado. Usa "Guardar como PDF" en el diálogo de impresión.', 'info');
    }

    /**
     * Export schedule as iCal (.ics) file
     */
    function exportICal(groupedSchedule, courses) {
        if (!groupedSchedule || groupedSchedule.length === 0) {
            showToast('No hay horario para exportar.', 'warning');
            return;
        }

        // Get next occurrence of each day
        const dayToNum = { dom: 0, lun: 1, mar: 2, mie: 3, jue: 4, vie: 5, sab: 6 };
        const today = new Date();

        function getNextDay(dayKey) {
            const target = dayToNum[dayKey];
            const current = today.getDay();
            let diff = target - current;
            if (diff <= 0) diff += 7;
            const next = new Date(today);
            next.setDate(today.getDate() + diff);
            return next;
        }

        function formatICalDate(date, timeStr) {
            const [h, m] = timeStr.split(':').map(Number);
            const d = new Date(date);
            d.setHours(h, m, 0, 0);
            const year = d.getFullYear();
            const month = String(d.getMonth() + 1).padStart(2, '0');
            const day = String(d.getDate()).padStart(2, '0');
            const hours = String(d.getHours()).padStart(2, '0');
            const minutes = String(d.getMinutes()).padStart(2, '0');
            return `${year}${month}${day}T${hours}${minutes}00`;
        }

        function uid() {
            return 'sp-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9);
        }

        let ical = [
            'BEGIN:VCALENDAR',
            'VERSION:2.0',
            'PRODID:-//StudyPlanner Pro//ES',
            'CALSCALE:GREGORIAN',
            'METHOD:PUBLISH',
            'X-WR-CALNAME:Horario de Estudio',
            'X-WR-TIMEZONE:America/Santo_Domingo'
        ];

        for (const block of groupedSchedule) {
            const dayDate = getNextDay(block.day);
            const dtStart = formatICalDate(dayDate, block.startTime);
            const dtEnd = formatICalDate(dayDate, block.endTime);
            const course = courses.find(c => c.id === block.courseId);
            const description = course && course.notes ? course.notes : '';

            ical.push('BEGIN:VEVENT');
            ical.push(`UID:${uid()}`);
            ical.push(`DTSTART:${dtStart}`);
            ical.push(`DTEND:${dtEnd}`);
            ical.push(`SUMMARY:📚 ${block.courseName}`);
            ical.push(`DESCRIPTION:Sesión de estudio - ${block.courseName}${description ? '\\n' + description : ''}`);
            ical.push('STATUS:CONFIRMED');
            ical.push(`RRULE:FREQ=WEEKLY;COUNT=12`); // Repeat for 12 weeks
            ical.push('BEGIN:VALARM');
            ical.push('TRIGGER:-PT15M');
            ical.push('ACTION:DISPLAY');
            ical.push(`DESCRIPTION:Hora de estudiar ${block.courseName}`);
            ical.push('END:VALARM');
            ical.push('END:VEVENT');
        }

        ical.push('END:VCALENDAR');

        const blob = new Blob([ical.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'horario_estudio.ics';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        showToast('Archivo iCal descargado. Impórtalo en Google Calendar, Outlook, etc.', 'success');
    }

    return { exportPDF, exportICal };
})();
