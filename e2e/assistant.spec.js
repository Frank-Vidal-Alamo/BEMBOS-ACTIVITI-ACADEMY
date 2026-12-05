import { devices, expect, test } from '@playwright/test'
import axe from 'axe-core'

const draft = page => page.locator('.voice-draft')
const field = page => page.getByRole('textbox', { name: /instrucción para el asistente/ })
const dialog = page => page.getByRole('dialog')
const ready = 'Quiero dos combos A lo pobre con hamburguesas medianas y papas grandes e Inca Kola Zero en ambos'
const cart = page => page.evaluate(() => JSON.parse(localStorage.getItem('bb_cart') || '[]'))

async function enter(page, text) {
  await field(page).fill(text)
  await field(page).press('Enter')
}

async function openText(page) {
  await page.getByRole('button', { name: /Abrir accesibilidad/ }).click()
  await dialog(page).getByRole('button', { name: 'Escribir al asistente' }).click()
  await expect(field(page)).toBeFocused()
}

test.beforeEach(async ({ page, baseURL }) => {
  const origin = new URL(baseURL).origin
  await page.route('**/*', route => new URL(route.request().url()).origin === origin
    ? route.continue() : route.abort())
})

test('pedido compuesto, confirmación contextual y repetición sin duplicados', async ({ page }) => {
  await page.goto('/')
  await openText(page)
  await enter(page, 'Sí')
  expect(await cart(page)).toEqual([])
  await enter(page, ready)
  await expect(draft(page)).toContainText('S/ 41.80')
  await expect(draft(page)).toContainText('Papa Grande')
  expect(await cart(page)).toEqual([])
  await enter(page, 'Confirmar')
  await expect.poll(() => cart(page)).toMatchObject([
    { id: 'b3', q: 2, u: 20.9, selection: { burger: 'medium', fries: 'large', drink: 'zero' } },
  ])
  await expect(draft(page)).toHaveCount(0)
  await enter(page, 'Confirmar')
  await expect(page.getByRole('alert')).toContainText(/no hay un borrador/i)
  const lines = await cart(page)
  expect(lines).toHaveLength(1)
  expect(lines[0].q).toBe(2)
})

test('completa y corrige un combo en varios turnos', async ({ page }) => {
  await page.goto('/')
  await openText(page)
  await enter(page, 'Quisiera dos combos A lo pobre')
  await expect(draft(page).getByRole('list', { name: 'Opciones de hamburguesa' })).toBeVisible()
  await enter(page, 'Mediana')
  await enter(page, 'Grandes')
  await enter(page, 'Inca Kola Zero')
  await expect(draft(page)).toContainText('Distribución de la bebida')
  await draft(page).getByRole('button', { name: 'Para todos' }).click()
  await enter(page, 'Mejor tres')
  await enter(page, 'Cambia las papas por medianas')
  await expect(draft(page)).toContainText('S/ 56.70')
  await draft(page).getByRole('button', { name: 'Confirmar y agregar' }).click()
  await expect(field(page)).toBeFocused()
  await expect.poll(() => cart(page)).toMatchObject([
    { id: 'b3', q: 3, u: 18.9, selection: { burger: 'medium', fries: 'medium', drink: 'zero' } },
  ])
})

test('aclara productos y opciones inválidas antes de autorizar cambios', async ({ page }) => {
  await page.goto('/')
  await openText(page)
  await enter(page, 'Dame un combo con papas grandes')
  await expect(draft(page).getByRole('heading')).toHaveText('Elige un producto')
  expect(await cart(page)).toEqual([])
  await enter(page, 'La segunda')
  await expect(draft(page)).toContainText('Combo Queso Tocino Black')
  await expect(draft(page)).toContainText('Papa Grande')
  await enter(page, 'Mediana')
  await enter(page, 'Fanta')
  await expect(page.getByRole('alert')).toContainText(/fanta/i)
  await enter(page, 'Confirma')
  expect(await cart(page)).toEqual([])
  await enter(page, 'Agua sin gas')
  await expect(draft(page).getByRole('button', { name: 'Confirmar y agregar' })).toBeVisible()
})

test('cancelar o navegar conserva el carrito y descarta el borrador', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('bb_cart', JSON.stringify([
    { k: 'fixture', id: 'b1', n: 'Combo Extrema Black', q: 1, u: 17.9 },
  ])))
  await page.goto('/')
  await openText(page)
  const original = await cart(page)
  await enter(page, ready)
  await draft(page).getByRole('button', { name: 'Cancelar borrador' }).click()
  await expect(draft(page)).toHaveCount(0)
  expect(await cart(page)).toEqual(original)
  await enter(page, ready)
  await enter(page, 'abre el menú')
  await expect(page.getByRole('heading', { name: 'Menú', exact: true })).toBeVisible()
  await openText(page)
  await expect(draft(page)).toHaveCount(0)
  await enter(page, 'confirma')
  expect(await cart(page)).toEqual(original)
})

test('el permiso de voz denegado deja operativo el canal escrito', async ({ page }) => {
  await page.addInitScript(() => {
    window.SpeechRecognition = class {
      start() { setTimeout(() => this.onerror?.({ error: 'not-allowed' }), 0) }
      abort() { this.onend?.() }
    }
  })
  await page.goto('/')
  await openText(page)
  await dialog(page).getByRole('button', { name: /^Activar voz continua/ }).click()
  await expect(dialog(page).locator('.voice-dock__status')).toContainText(/permiso.*bloqueado/i)
  await enter(page, ready)
  await expect(draft(page)).toContainText('S/ 41.80')
  expect(await cart(page)).toEqual([])
})

test('voz simulada y texto comparten borrador, corrección y confirmación', async ({ page }) => {
  await page.addInitScript(() => {
    window.voiceFixture = { starts: 0, spoken: [] }
    window.SpeechRecognition = class {
      start() {
        window.voiceFixture.recognition = this
        window.voiceFixture.starts++
        setTimeout(() => this.onstart?.(), 0)
      }
      stop() { setTimeout(() => this.onend?.(), 0) }
      abort() { this.stop() }
    }
    Object.defineProperty(window, 'speechSynthesis', { value: {
      cancel() {},
      speak(utterance) {
        window.voiceFixture.spoken.push(utterance.text)
        utterance.onstart?.()
        setTimeout(() => utterance.onend?.(), 0)
      },
    }, configurable: true })
  })
  await page.goto('/')
  expect(await page.evaluate(() => window.voiceFixture.starts)).toBe(0)
  await openText(page)
  await dialog(page).getByRole('button', { name: /^Activar voz continua/ }).click()
  await expect.poll(() => page.evaluate(() => window.voiceFixture.starts)).toBeGreaterThanOrEqual(2)
  expect(await page.evaluate(() => window.voiceFixture.recognition.lang)).toBe('es-PE')
  await page.evaluate(text => {
    const event = { resultIndex: 0, results: [[{ transcript: text }]] }
    window.voiceFixture.recognition.onresult(event)
    window.voiceFixture.recognition.onresult(event)
  }, ready)
  await expect(draft(page)).toContainText('S/ 41.80')
  expect(await page.evaluate(() => window.voiceFixture.spoken.filter(text => /confirmas agregar/i.test(text)).length)).toBe(1)
  await dialog(page).getByRole('button', { name: /Corregir transcripción/ }).click()
  await expect(field(page)).toHaveValue(ready)
  await dialog(page).getByRole('button', { name: /^Detener voz/ }).click()
  await enter(page, 'Mejor tres')
  await enter(page, 'Sí')
  await expect.poll(() => cart(page)).toMatchObject([{ id: 'b3', q: 3, u: 20.9 }])
})

test('Inicio y borrador conservan semántica y controles accesibles', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1, name: /Bembos.*Inicio/ })).toBeAttached()
  await page.addScriptTag({ content: axe.source })
  const ids = await page.evaluate(async () => {
    const report = await window.axe.run(document, { runOnly: ['aria-prohibited-attr', 'page-has-heading-one'] })
    return report.violations.map(item => item.id)
  })
  expect(ids).toEqual([])
  await openText(page)
  await enter(page, ready)
  const draftIssues = await page.evaluate(async () => {
    const report = await window.axe.run(document.querySelector('#voice-assistant'), {
      runOnly: ['aria-prohibited-attr', 'button-name', 'label', 'label-content-name-mismatch', 'color-contrast'],
    })
    return report.violations.map(item => ({ id: item.id, nodes: item.nodes.map(node => node.target) }))
  })
  expect(draftIssues).toEqual([])
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: /Abrir accesibilidad/ })).toBeFocused()
})

test('recomienda por presupuesto y permite continuar con el resultado', async ({ page }) => {
  await page.goto('/')
  await openText(page)
  await enter(page, 'Tengo 15 soles, ¿qué me recomiendas?')
  const first = draft(page).getByRole('button').first()
  await expect(first).toContainText('Inca Kola personal · S/ 4.50')
  await first.click()
  await expect(draft(page)).toContainText('1 × Inca Kola personal')
  expect(await cart(page)).toEqual([])
})

test.describe('asistente móvil', () => {
  const { defaultBrowserType, ...pixel } = devices['Pixel 7']
  test.use(pixel)
  test('permite revisar y cancelar un borrador con texto ampliado y tacto', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: /Abrir accesibilidad/ }).tap()
    const scale = dialog(page).getByRole('button', { name: /150\s*%/ })
    await scale.tap()
    await dialog(page).getByRole('button', { name: 'Escribir al asistente' }).tap()
    await enter(page, ready)
    await expect(draft(page).getByRole('button', { name: 'Confirmar y agregar' })).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    await draft(page).getByRole('button', { name: 'Cancelar borrador' }).tap()
    expect(await cart(page)).toEqual([])
  })
})
