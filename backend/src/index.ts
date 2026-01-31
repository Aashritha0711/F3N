import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

import authRouter from './routes/auth';
import usersRouter from './routes/users';
import notesRouter from './routes/notes';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());



app.use('/api/auth', authRouter);
app.use('/api/users', usersRouter);
app.use('/api/notes', notesRouter);

app.listen(3001, () => console.log('Server running'));
