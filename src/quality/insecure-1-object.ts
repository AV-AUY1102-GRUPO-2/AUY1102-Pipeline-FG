import express, { Request, Response } from 'express';
import escapeHtml from 'escape-html';

export const app = express();

// No revelar el framework en las cabeceras
app.disable('x-powered-by');
app.use(express.urlencoded({ extended: false }));

export function greet(req: Request, res: Response): void {
  const username = String(req.body?.username ?? '');
  // Se responde JSON en vez de HTML: el navegador no ejecuta el texto como código
  res.json({ message: `Hello ${escapeHtml(username)}` });
}

app.post('/', greet);

if (require.main === module) {
  app.listen(3000, () => {
    console.log('Server is running on port 3000');
  });
}