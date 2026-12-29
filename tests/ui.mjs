import { spawn } from 'child_process'
import { mkdirSync } from 'fs'
import assert from 'assert/strict'

const { chromium } = await import(process.env.PLAYWRIGHT ?? 'playwright')
const url = 'http://localhost:3997'
const widths = [360, 390, 768, 1280]
const out = process.env.SHOTS ?? 'ui-shots'
mkdirSync(out, { recursive: true })
const server = spawn('npx', ['tsx', 'server/src/index.ts'], { env: { ...process.env, PORT: '3997', MONGODB_URI: '' }, stdio: 'inherit', detached: true })
const problems = []
const wait = ms => new Promise(r => setTimeout(r, ms))

async function audit(page, screen) {
  await wait(1800)
  for (const width of widths) {
    await page.setViewportSize({ width, height: 800 })
    await wait(250)
    const found = await page.evaluate(() => {
      const list = []
      const limit = document.documentElement.clientWidth
      if (document.documentElement.scrollWidth > limit) list.push(`page scrolls sideways: ${document.documentElement.scrollWidth}`)
      for (const el of document.querySelectorAll('body *')) {
        if (el.closest('svg')) continue
        const box = el.getBoundingClientRect()
        if (!box.width || !box.height) continue
        const name = `${el.tagName} "${(el.textContent ?? '').trim().slice(0, 30)}"`
        if (box.right > limit + 1 || box.left < -1) list.push(`outside viewport: ${name}`)
        if (el.matches('button, select, input:not([type=radio])') && box.height < 43) list.push(`small touch target ${Math.round(box.height)}px: ${name}`)
      }
      return list.slice(0, 5)
    })
    found.forEach(f => problems.push(`${screen} @${width}: ${f}`))
    await page.screenshot({ path: `${out}/${screen}-${width}.png`, fullPage: true })
  }
  await page.setViewportSize({ width: 390, height: 800 })
}

let browser
try {
  while (!(await fetch(`${url}/health`).catch(() => null))) await wait(200)
  browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {})
  const pages = []
  for (let i = 0; i < 4; i++) {
    const context = await browser.newContext({ viewport: { width: 390, height: 800 } })
    const page = await context.newPage()
    page.on('pageerror', e => problems.push(`page error: ${e.message}`))
    page.on('dialog', d => d.accept())
    await page.goto(url)
    pages.push(page)
  }
  const [host, ...guests] = pages
  const button = (page, name) => page.getByRole('button', { name })

  await audit(host, '01-landing')
  await button(host, 'How to Play').first().click()
  for (let step = 1; step <= 8; step++) {
    await host.getByText(`Step ${step} of 8`, { exact: true }).waitFor()
    if (step === 1 || step === 4) await audit(host, `02-tutorial-${step}`)
    if (step < 8) await button(host, 'Next').click()
  }
  await button(host, 'Start playing').click()

  await host.getByLabel('Your name').nth(1).fill('Asha')
  await button(host, 'Create Room').click()
  await host.getByText('Room code', { exact: true }).waitFor()
  const code = await host.locator('[data-spot=lobby] p').nth(1).innerText()
  for (const [i, name] of ['Bhavna', 'Chirag', 'Maximiliano Long'].entries()) {
    await guests[i].goto(`${url}/?code=${code}`)
    await guests[i].getByLabel('Your name').first().fill(name)
    await button(guests[i], 'Join Room').click()
    await guests[i].getByText('Room code', { exact: true }).waitFor()
  }
  for (const page of pages) await button(page, 'I’m ready').click()
  await audit(host, '03-lobby')
  await button(host, 'Start game').click()

  await host.getByText('Case 01').waitFor()
  await audit(host, '04-briefing')
  for (const page of pages) await button(page, 'Get my secret role').click()
  for (const page of pages) await button(page, 'Reveal my role').click()
  await audit(host, '05-reveal')
  const roles = []
  for (const page of pages) roles.push(await page.locator('[data-spot=reveal] h2').innerText())
  const saboteur = pages[roles.indexOf('Saboteur')]
  const investigator = pages[roles.indexOf('Investigator')]
  for (const page of pages) await button(page, 'I understand my role').click()

  await investigator.getByText('Evidence board').waitFor()
  await audit(investigator, '06-clues')
  await investigator.locator('.clue').first().click()
  await audit(investigator, '07-clue-open')
  const faint = await investigator.evaluate(() => [...document.querySelectorAll('.dossier button')].filter(b => getComputedStyle(b).color === 'rgb(244, 241, 233)').map(b => b.textContent))
  if (faint.length) problems.push(`unreadable buttons on paper: ${faint.join()}`)
  await investigator.getByRole('tab', { name: 'Missions' }).click()
  await investigator.locator('article b', { hasText: 'Access Code Reconstruction' }).click()
  await audit(investigator, '08-mission-code')
  await investigator.getByLabel('4-digit access code').fill('0000')
  await button(investigator, 'Unlock').click()
  await investigator.getByText('Workstation locked').waitFor()
  await wait(5500)
  await investigator.locator('article b', { hasText: 'Memory Recovery' }).click()
  await button(investigator, 'Reveal the torn note').click()
  await investigator.getByText(/Memorise/).waitFor()
  await investigator.getByRole('button', { name: 'Recover' }).waitFor({ timeout: 12000 })
  await audit(investigator, '09-mission-memory')
  await investigator.locator('article b', { hasText: 'Timeline Reconstruction' }).click()
  await audit(investigator, '10-mission-timeline')
  await saboteur.getByRole('tab', { name: 'Ability' }).click()
  await saboteur.getByLabel('Note to plant').selectOption('alibi')
  await button(saboteur, 'Plant note').click()
  await audit(saboteur, '11-saboteur')
  await button(host, 'Host: end this phase now').click()

  await investigator.getByText('Emergency meeting').first().waitFor()
  await investigator.locator('.clue').first().click()
  await button(investigator, 'Attach to message').click()
  await investigator.getByRole('textbox', { name: 'Message' }).fill('This record narrows it to two people. averyveryveryveryveryveryveryveryveryveryveryverylongword')
  await button(investigator, 'Send message').click()
  await investigator.getByText('Make a formal accusation').click()
  await investigator.getByLabel('Player to accuse').selectOption({ index: 1 })
  await investigator.getByLabel('Reason for accusation').fill('Your story keeps changing')
  await button(investigator, 'Accuse').click()
  await audit(investigator, '12-discussion')
  for (const page of pages) await button(page, /Ready to vote/).click()

  await host.getByText('Secret ballot').waitFor()
  await audit(host, '13-vote')
  const names = ['Asha', 'Bhavna', 'Chirag', 'Maximiliano Long']
  const bad = names[roles.indexOf('Saboteur')]
  for (const [i, page] of pages.entries()) {
    await page.locator('fieldset').first().getByRole('button').first().click()
    const target = names[i] === bad ? names[(i + 1) % 4] : bad
    await page.locator('fieldset').nth(1).getByRole('button', { name: target }).click()
    await button(page, 'Lock my vote (final)').click()
    if (i === 0) await audit(page, '14-vote-locked')
  }
  await host.getByRole('heading', { name: 'Who was who' }).waitFor()
  await wait(1500)
  await audit(host, '15-results')
  await host.reload()
  await host.getByRole('heading', { name: 'Who was who' }).waitFor()
  await button(host, 'Rematch in this room').click()
  await host.getByText('Room code', { exact: true }).waitFor()

  console.log(problems.length ? problems.join('\n') : 'no layout or runtime problems found')
  assert.equal(problems.length, 0)
} finally {
  await browser?.close()
  process.kill(-server.pid)
}
