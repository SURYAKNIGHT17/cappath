import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');

  return {
    plugins: [react()],
    server: {
      proxy: {
        '/api': {
          target: 'http://127.0.0.1:8000',
          changeOrigin: true,
        },
        '/proxy/groq': {
          target: 'https://api.groq.com',
          changeOrigin: true,
          secure: true,
          rewrite: (path) => path.replace(/^\/proxy\/groq/, '/openai/v1/chat/completions'),
          headers: {
            Authorization: `Bearer ${env.VITE_GROQ_API_KEY || ''}`,
          },
        },
        '/proxy/hf': {
          target: 'https://router.huggingface.co',
          changeOrigin: true,
          secure: true,
          rewrite: (path) => path.replace(/^\/proxy\/hf/, '/hf-inference'),
          headers: {
            Authorization: `Bearer ${env.VITE_HF_API_KEY || ''}`,
          },
        },
      },
    },
  };
});
