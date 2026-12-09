function parseSlotTimeRange(dateStr, slotLabel) {
    // Expected slotLabel format: "09:00 AM - 10:00 AM" .. "04:00 PM - 05:00 PM"
    const match = String(slotLabel || '').match(
        /(\d{1,2}):(\d{2})\s*(AM|PM)\s*-\s*(\d{1,2}):(\d{2})\s*(AM|PM)/i
    );

    const to24Hour = (h, m, mer) => {
        let hour = Number(h) % 12;
        if (String(mer).toUpperCase() === 'PM') hour += 12;
        return { hour, minute: Number(m) };
    };

    const [year, month, day] = String(dateStr).split('-').map(Number);

    const start24 = match
        ? to24Hour(match[1], match[2], match[3])
        : { hour: 9, minute: 0 };
    const end24 = match
        ? to24Hour(match[4], match[5], match[6])
        : { hour: 10, minute: 0 };

    const startLocal = new Date(
        year || 2026,
        (month || 1) - 1,
        day || 1,
        start24.hour,
        start24.minute,
        0
    );
    const endLocal = new Date(
        year || 2026,
        (month || 1) - 1,
        day || 1,
        end24.hour,
        end24.minute,
        0
    );

    return { startLocal, endLocal };
}

function toCompactUtcStamp(dateObj) {
    return dateObj.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

function escapeIcsText(text) {
    return String(text || '')
        .replace(/\\/g, '\\\\')
        .replace(/;/g, '\\;')
        .replace(/,/g, '\\,')
        .replace(/\r?\n/g, '\\n');
}

function buildCalendarBundle({
    attemptId,
    candidateName,
    candidateEmail,
    jobTitle,
    slotDate,
    slotLabel,
    durationMinutes = 45,
    totalQuestions = 25,
    passingScore = 18,
    assessmentUrl = 'http://localhost:5173/hiring',
}) {
    const { startLocal, endLocal } = parseSlotTimeRange(slotDate, slotLabel);
    const startUtc = toCompactUtcStamp(startLocal);
    const endUtc = toCompactUtcStamp(endLocal);
    const stampNow = toCompactUtcStamp(new Date());

    const summary = `NovaStack Screening Slot: ${jobTitle}`;
    const descriptionLines = [
        `Candidate: ${candidateName} (${candidateEmail})`,
        `Role: ${jobTitle}`,
        `Booked Slot: ${slotDate} (${slotLabel})`,
        `Assessment Link: ${assessmentUrl}`,
        '',
        'Exam & Proctoring Rules:',
        `- Format: ${totalQuestions} MCQs | Duration: ${durationMinutes} minutes | Cutoff: ${passingScore}/${totalQuestions}`,
        '- Full-screen mode is required throughout the test.',
        '- No tab switching, window blur, split-screen, copy/paste, or right-click.',
        '- Maximum of 2 warnings allowed; the 3rd violation auto-submits the assessment.',
    ];
    const descriptionPlain = descriptionLines.join('\n');

    const icsContent = [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//NovaStack//Automated Hiring Portal//EN',
        'CALSCALE:GREGORIAN',
        'METHOD:REQUEST',
        'BEGIN:VEVENT',
        `UID:screening-${attemptId}@novastack.local`,
        `DTSTAMP:${stampNow}`,
        `DTSTART:${startUtc}`,
        `DTEND:${endUtc}`,
        `SUMMARY:${escapeIcsText(summary)}`,
        `DESCRIPTION:${escapeIcsText(descriptionPlain)}`,
        `LOCATION:${escapeIcsText(assessmentUrl)}`,
        'STATUS:CONFIRMED',
        'BEGIN:VALARM',
        'TRIGGER:-PT15M',
        'ACTION:DISPLAY',
        'DESCRIPTION:Upcoming NovaStack MCQ Screening Assessment in 15 minutes',
        'END:VALARM',
        'END:VEVENT',
        'END:VCALENDAR',
    ].join('\r\n');

    const googleUrl = new URL('https://calendar.google.com/calendar/render');
    googleUrl.searchParams.set('action', 'TEMPLATE');
    googleUrl.searchParams.set('text', summary);
    googleUrl.searchParams.set('dates', `${startUtc}/${endUtc}`);
    googleUrl.searchParams.set('details', descriptionPlain);
    googleUrl.searchParams.set('location', assessmentUrl);

    const outlookUrl = new URL('https://outlook.live.com/calendar/0/deeplink/compose');
    outlookUrl.searchParams.set('path', '/calendar/action/compose');
    outlookUrl.searchParams.set('rru', 'addevent');
    outlookUrl.searchParams.set('subject', summary);
    outlookUrl.searchParams.set('startdt', startLocal.toISOString());
    outlookUrl.searchParams.set('enddt', endLocal.toISOString());
    outlookUrl.searchParams.set('body', descriptionPlain);
    outlookUrl.searchParams.set('location', assessmentUrl);

    return {
        icsFilename: `NovaStack-${jobTitle.replace(/[^a-zA-Z0-9_-]/g, '_')}-${slotDate}.ics`,
        icsContent,
        googleCalendarUrl: googleUrl.toString(),
        outlookCalendarUrl: outlookUrl.toString(),
    };
}

module.exports = { buildCalendarBundle };