import { defineConfig } from 'vite';

// หน้าเว็บรันที่ 5173 และส่งต่อ /api + socket.io ไปหลังบ้านที่พอร์ต 3000
// host: true = เปิดให้อุปกรณ์อื่น (เช่น มือถือ) ในวง Wi-Fi เดียวกันเข้าได้
export default defineConfig({
  server: {
    host: true,
    port: 5173,
    proxy: {
      '/api': 'http://localhost:3000',
      '/socket.io': { target: 'http://localhost:3000', ws: true }
    }
  }
});
