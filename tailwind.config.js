/** Colores = variables CSS, así los modos de accesibilidad cambian toda la UI */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: { extend: {
    colors: { brand:'var(--b)', sun:'var(--y)', alert:'var(--r)', onalert:'var(--onr)', surface:'var(--bg)', ink:'var(--tx)', muted:'var(--mu)', card:'var(--card)', line:'var(--ln)', soft:'var(--soft)', ok:'var(--ok)' },
    fontFamily: { sans: ['var(--ff)'] }
  } },
  plugins: []
}
