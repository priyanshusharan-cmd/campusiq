/** A real fifth-semester timetable, copied the way the assistant is asked to copy it. */
export const HEADER = ['8.00- 8.55', '8.55 -9.50', '9:50- 10.45', '10.45-11.15', '11:15- 12:10', '12:10-01:05', '01:05- 02:00', '02:00-02:55', '02:55- 03:50', '3:50 - 4:45', '4:45 - 5:40'];

export const BMSCE_GRID = {
  semester: 5,
  header: HEADER,
  rows: [
    { label: 'MON', cells: ['', '', '', '', '', 'AI [403]', '<PE>', 'LUNCH BREAK', 'CC LAB [LAB-SH] (B1-ANP,B2-SAH)', '>', ''] },
    { label: 'TUE', cells: ['', '', '', '', '<PE>', 'DEV-T [405]', '>', '^', 'CN [405]', '', ''] },
    { label: 'WED', cells: ['', '', '', '', 'OOM [403]', '>', 'AI [403]', '^', 'AI LAB [BSN-PG-LAB] (B1-RSH,B2-AG, B3-GAN,B4-AP)', '>', ''] },
    { label: 'THU', cells: ['', '', '', '', '<PE>', 'CN [403]', 'AI [403]', '^', 'OOM LAB [LAB-SH] (B1-DPS,B2-GAN,B3-PA,B4-SSD)', '>', ''] },
    { label: 'FRI', cells: ['', '', '', '', 'CN [405]', 'DEV [405]', 'Seminar / Workshop / Proctor Meet', '^', 'CN LAB [LAB-SH] (B1-RKM,B2-PN,B3-ANP,B4-ANP)', '>', ''] },
    { label: 'SAT', cells: ['', 'BIS LAB [LAB1-2] (B1-GAN,B2-PN,B3-GAN,B4-APS)', '>', '', 'DEV [403]', '', '', '^', '', '', ''] },
  ],
  courses: [
    { text: 'Object Oriented Modelling 2-0-1 [23CS5PCOOM]', faculty: 'DEEPIKA S[DPS]' },
    { text: 'Data Exploration and Visualization 2-1-0 [23CS5PCDEV]', faculty: 'Prof. AMITH PRADHAAN[AP]' },
    { text: 'Artificial Intelligence 3-0-1 [23CS5PCAIN]', faculty: 'Prof. RASHMI H [RSH]' },
    { text: 'NCMC[23/24CS5NCXXX]', faculty: '' },
    { text: 'Computer Networks 3-0-1 [23CS5PCCON]', faculty: 'Prof. RAMYA K M[RKM]' },
    { text: 'Environmental Studies 1-0-0 [23CV5HSEVS]', faculty: 'Prof. REZNI[RZ]' },
    { text: 'Bio Inspired Systems 0-0-1 [23CS5BSBIS]', faculty: 'Prof. PRAVEEN N[PN]' },
    { text: 'PE 3-0-0 [23CS5PE XXX]', faculty: '' },
    { text: 'AE 0-0-1 [23CS5AE XXX]', faculty: '-' },
    { text: 'Mini Project 0-0-1 [23CS5PWMIP]', faculty: 'Co-ordinator: Prof. SANDHYA A KULKARNI[SAK]' },
  ],
};
