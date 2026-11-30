// Field definitions for the generic admin content modules (create / edit / delete / search).
export type FieldType = "text" | "textarea" | "richtext" | "date" | "number" | "select" | "image" | "images" | "checkbox";
export type FieldDef = { name: string; label: string; type: FieldType; required?: boolean; options?: [string, string][]; help?: string; max?: number };
export type ModelDef = { title: string; description: string; titleField: string; subtitleField?: string; publicPath?: string; fields: FieldDef[]; hasStatus: boolean };

const calendarCategories: [string, string][] = [["SCHOOL_EVENT", "School event"], ["HOLIDAY", "Holiday"], ["EXAMINATION", "Examination"], ["PTM", "Parent-teacher meeting"], ["ADMISSION", "Admission"], ["ACTIVITY", "Activity"], ["OTHER", "Other"]];
const academicEntryTypes: [string, string][] = [["SESSION", "Academic session"], ["TERM", "Term"], ["EXAMINATION", "Examination"], ["PTM", "Parent-teacher meeting"], ["HOLIDAY", "Holiday"]];

export const contentModels: Record<string, ModelDef> = {
  calendar: {
    title: "School Calendar", description: "Holidays, examinations, meetings and other dated school calendar items.", titleField: "title", subtitleField: "category", publicPath: "/events", hasStatus: true,
    fields: [
      { name: "title", label: "Title", type: "text", required: true, max: 200 },
      { name: "category", label: "Category", type: "select", options: calendarCategories },
      { name: "startDate", label: "Start date", type: "date", required: true },
      { name: "endDate", label: "End date (optional)", type: "date" },
      { name: "eventTime", label: "Time (optional)", type: "text", max: 60 },
      { name: "venue", label: "Venue (optional)", type: "text", max: 200 },
      { name: "description", label: "Description", type: "textarea", max: 2000 },
      { name: "isImportant", label: "Mark as important", type: "checkbox" },
    ],
  },
  "academic-calendar": {
    title: "Academic Calendar", description: "Session dates, terms, examinations, PTMs and holidays shown on the Academic Calendar page.", titleField: "title", subtitleField: "entryType", publicPath: "/academics/academic-calendar", hasStatus: true,
    fields: [
      { name: "title", label: "Entry title", type: "text", required: true, max: 200 },
      { name: "entryType", label: "Entry type", type: "select", options: academicEntryTypes },
      { name: "sessionName", label: "Session (e.g. 2026-27)", type: "text", max: 40 },
      { name: "startDate", label: "Start date", type: "date" },
      { name: "endDate", label: "End date", type: "date" },
      { name: "classes", label: "Classes", type: "text", max: 200 },
      { name: "description", label: "Description", type: "textarea", max: 2000 },
      { name: "sortOrder", label: "Display order", type: "number" },
    ],
  },
  subjects: {
    title: "Subjects", description: "Subjects listed on the Subjects page, optionally by class.", titleField: "name", subtitleField: "className", publicPath: "/academics/subjects", hasStatus: true,
    fields: [
      { name: "name", label: "Subject name", type: "text", required: true, max: 120 },
      { name: "shortName", label: "Short name / code", type: "text", max: 40 },
      { name: "className", label: "Class / grade", type: "text", max: 80 },
      { name: "department", label: "Department / group", type: "text", max: 120 },
      { name: "description", label: "Description", type: "textarea", max: 2000 },
      { name: "sortOrder", label: "Display order", type: "number" },
    ],
  },
  "co-curricular": {
    title: "Co-curricular Activities", description: "Clubs and activities listed on the Co-curricular Activities page.", titleField: "name", subtitleField: "category", publicPath: "/academics/co-curricular-activities", hasStatus: true,
    fields: [
      { name: "name", label: "Activity name", type: "text", required: true, max: 160 },
      { name: "category", label: "Category", type: "text", required: true, max: 120 },
      { name: "ageGroup", label: "Classes / age group", type: "text", max: 120 },
      { name: "description", label: "Description", type: "textarea", max: 2000 },
      { name: "image", label: "Photo", type: "image" },
      { name: "sortOrder", label: "Display order", type: "number" },
    ],
  },
  sports: {
    title: "Sports", description: "Sports and games listed on the Sports page.", titleField: "name", subtitleField: "category", publicPath: "/academics/sports", hasStatus: true,
    fields: [
      { name: "name", label: "Sport name", type: "text", required: true, max: 160 },
      { name: "category", label: "Category (e.g. Outdoor, Indoor, Athletics)", type: "text", required: true, max: 120 },
      { name: "ageGroup", label: "Classes / age group", type: "text", max: 120 },
      { name: "description", label: "Description", type: "textarea", max: 2000 },
      { name: "achievements", label: "Achievements (only verified results)", type: "richtext", max: 5000 },
      { name: "image", label: "Main photo", type: "image" },
      { name: "images", label: "More photos", type: "images" },
      { name: "sortOrder", label: "Display order", type: "number" },
    ],
  },
};
