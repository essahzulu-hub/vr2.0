-- Optional: run this once to copy the original built-in timetable into Supabase.
-- After this, the admin dashboard can edit or delete these lessons.

insert into public.timetable (day, time, end_time, subject, teacher, room) values
('Mon','08:00','08:45','Mathematics','Ms. Owusu','Room 204'),
('Mon','09:00','09:45','English','Mr. Adjei','Room 112'),
('Mon','10:30','11:15','Biology','Dr. Mensah','Lab 2'),
('Mon','12:00','12:45','History','Mrs. Boateng','Room 118'),
('Tue','08:00','08:45','Computer Science','Mr. Tetteh','ICT Lab'),
('Tue','09:00','09:45','Mathematics','Ms. Owusu','Room 204'),
('Tue','10:30','11:15','Art & Design','Ms. Arthur','Studio 1'),
('Tue','12:00','12:45','Physics','Mr. Danso','Lab 1'),
('Wed','08:00','08:45','English','Mr. Adjei','Room 112'),
('Wed','09:00','09:45','Biology','Dr. Mensah','Lab 2'),
('Wed','10:30','11:15','Mathematics','Ms. Owusu','Room 204'),
('Wed','12:00','12:45','Music','Mr. Kusi','Hall B'),
('Thu','08:00','08:45','Physics','Mr. Danso','Lab 1'),
('Thu','09:00','09:45','History','Mrs. Boateng','Room 118'),
('Thu','10:30','11:15','Computer Science','Mr. Tetteh','ICT Lab'),
('Thu','12:00','12:45','English','Mr. Adjei','Room 112'),
('Fri','08:00','08:45','Mathematics','Ms. Owusu','Room 204'),
('Fri','09:00','09:45','Art & Design','Ms. Arthur','Studio 1'),
('Fri','10:30','11:15','Biology','Dr. Mensah','Lab 2'),
('Fri','12:00','12:45','Assembly','School office','Main hall');
