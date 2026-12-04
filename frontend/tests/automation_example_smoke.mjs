import assert from 'node:assert/strict'
import { chromium, expect } from '@playwright/test'

const baseURL = process.argv[2] || 'http://127.0.0.1:18862'
const browser = await chromium.launch({channel:'chrome', headless:true})
try {
  const page = await browser.newPage({baseURL})
  const accountState = async () => {
    const account = await (await page.request.get('/api/paper/account')).json()
    const automation = await (await page.request.get('/api/automation')).json()
    return {cash:account.cash, holdings:account.positions.map(p=>[p.symbol,p.shares]),
      orders:account.orders, automation}
  }
  const before = await accountState()
  await page.goto('/#paper-automation')
  const result = page.getByRole('status', {name:'Example trade result'})
  for (let run = 0; run < 2; run++) {
    const reply = page.waitForResponse(r => r.url().endsWith('/api/automation/example'))
    await page.getByRole('button', {name:'Run example trade'}).click()
    assert.ok((await reply).ok())
    await expect(result).toContainText('SMA crossover: up')
    await expect(result).toContainText('Mock reviewer: accept · Backend check: valid')
    await expect(result).toContainText('Bought 4 AAPL shares at $100 each')
    await expect(result).toContainText('Example account: $1000 → $600 cash · 4 shares')
  }
  assert.deepEqual(await accountState(), before)
  console.log('PASS: two example runs showed the crossover, checked buy and fill, with the workstation account and automation history preserved.')
} finally {
  await browser.close()
}
