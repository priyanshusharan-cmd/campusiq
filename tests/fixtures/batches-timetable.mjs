/** A timetable with labs for two batches at the same time and a column with credits, as a small model copied it. */
export const BATCHES_GRID = {
  semester: 5,
  header: ["9:00-9:55", "9:55-10:50", "10:50-11:10", "11:10-12:05", "12:05-1:00", "1:00-1:45", "1:45-2:40", "2:40-3:35", "3:35-4:30"],
  rows: [
    { label: "MON", cells: ["CN", "AI", "BREAK", "TFC", "SEP", "LUNCH", "CN LAB (B1) / AI LAB (B2)", ">", ""] },
    { label: "TUE", cells: ["TFC", "CN", "^", "AI", "RM", "^", "EVS", "", ""] },
    { label: "WED", cells: ["AI LAB (B1) / CN LAB (B2)", ">", "^", "SEP", "TFC", "^", "RM", "CN", ""] },
    { label: "THU", cells: ["SEP", "RM", "^", "CN", "AI", "^", "PROJECT WORK", ">", ">"] },
    { label: "FRI", cells: ["AI", "TFC", "^", "EVS", "SEP", "^", "", "", ""] },
    { label: "SAT", cells: ["RM", "SEP", "^", "", "", "^", "", "", ""] },
  ],
  courses: [
    { text: "Computer Networks 4 [23CS5PCCON]", faculty: "Dr. Kavitha Rao" },
    { text: "Artificial Intelligence 4 [23CS5PCAIN]", faculty: "Prof. Sandeep Varma" },
    { text: "Theoretical Foundations of Computations 4 [23CS5PCTFC]", faculty: "Dr. Nagarathna N" },
    { text: "Software Engineering and Project Management 3 [23CS5PCSEP]", faculty: "Prof. Latha N R" },
    { text: "Research Methodology and IPR 2 [23CS5HSRMI]", faculty: "Dr. Anitha S" },
    { text: "Environmental Studies 1 [23MA5BSEVS]", faculty: "Prof. Ramesh K" },
    { text: "Project Work 1 2 [23CS5PWPRJ]", faculty: "Dr. Kavitha Rao" },
  ],
};
