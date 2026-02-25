/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        node1: '#4CAF50',  // Green
        node2: '#2196F3',  // Blue
        node3: '#FF9800',  // Orange
      },
    },
  },
  plugins: [],
}
