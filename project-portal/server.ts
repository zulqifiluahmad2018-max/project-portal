import express from 'express';
import { createServer as createViteServer } from 'vite';
import * as xlsx from 'xlsx';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.SUPABASE_URL || 'https://sdaxhwpxiykyfujzcmjs.supabase.co';
const supabaseKey = process.env.SUPABASE_KEY || 'sb_secret_aC1r5uUG-8GeCl4PaG6I5Q_Q2jnsLsl';
const supabase = createClient(supabaseUrl, supabaseKey);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '50mb' }));

  app.get('/api/settings', async (req, res) => {
    try {
      const { data, error } = await supabase.from('settings').select('key, value');
      if (error) throw error;
      const settings = data.reduce((acc: any, row: any) => ({ ...acc, [row.key]: row.value }), {});
      res.json({ 
        form_status: settings.form_status || 'open',
        candidate_picture: settings.candidate_picture || ''
      });
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch settings' });
    }
  });

  app.post('/api/registrations', async (req, res) => {
    try {
      const { data, error } = await supabase.from('registrations').insert([req.body]).select('id').single();
      if (error) throw error;
      res.json({ success: true, id: data.id });
    } catch (error) {
      res.status(500).json({ error: 'Failed to save registration' });
    }
  });

  app.get('/api/registrations/search', async (req, res) => {
    try {
      const { q } = req.query;
      const { data, error } = await supabase
        .from('registrations')
        .select('*')
        .or(`email.ilike.%${q}%,phone_no.ilike.%${q}%,full_name.ilike.%${q}%`);
      if (error) throw error;
      res.json(data);
    } catch (error) {
      res.status(500).json({ error: 'Search failed' });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({ server: { middlewareMode: true }, appType: 'spa' });
    app.use(vite.middlewares);
  } else {
    app.use(express.static('dist'));
  }

  app.listen(PORT, '0.0.0.0', () => console.log(`Server running on port ${PORT}`));
}
startServer();