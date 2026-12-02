import { course, type TSubjects } from "../constants/course";

export interface TodayClassItem {
  subjectName: string;
  subjectCode: string;
  subjectColor: string;
  building: string;
  room: string;
  startTime: string;
  endTime: string;
  professor: TSubjects["professor"];
  activities: TSubjects["activities"];
}

const daysMap: Record<number, string> = {
  0: "sunday",
  1: "monday",
  2: "tuesday",
  3: "wednesday",
  4: "thursday",
  5: "friday",
  6: "saturday",
};

export const getClassesForDay = (dayOffset = 0): TodayClassItem[] => {
  const targetDate = new Date();
  targetDate.setDate(targetDate.getDate() + dayOffset);
  const targetWeekDay = daysMap[targetDate.getDay()];

  const classesForDay: TodayClassItem[] = [];

  course.subjects.forEach((subject) => {
    if (subject.classes !== "online" && Array.isArray(subject.classes)) {
      subject.classes.forEach((cls) => {
        if (cls.weekDay.toLowerCase() === targetWeekDay) {
          classesForDay.push({
            subjectName: subject.name,
            subjectCode: subject.code,
            subjectColor: subject.color,
            building: cls.building,
            room: cls.room,
            startTime: cls.startTime,
            endTime: cls.endTime,
            professor: subject.professor,
            activities: subject.activities,
          });
        }
      });
    }
  });

  return classesForDay.sort((a, b) => a.startTime.localeCompare(b.startTime));
};
