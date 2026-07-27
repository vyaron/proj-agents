import { expect, test, type Page } from '@playwright/test'

// The backend keeps state in memory and is shared across this file, so tests
// assert on their own uniquely-tagged messages rather than on exact counts.
function uniqueText(label: string): string {
  return `${label} ${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
}

// The conversation title is the accessible name of the header's profile button,
// not a heading — a heading cannot live inside a button.
function profileButton(page: Page, name: string) {
  return page.getByRole('button', { name: `View ${name}'s profile` })
}

async function openConversation(page: Page, name: string): Promise<void> {
  await page.goto('/')
  await page.getByRole('button', { name: new RegExp(name) }).click()
  await expect(profileButton(page, name)).toBeVisible()
}

async function send(page: Page, content: string): Promise<void> {
  await page.getByLabel('Message').fill(content)
  await page.getByLabel('Send').click()
}

test('shows the chat list on load', async ({ page }) => {
  await page.goto('/')

  await expect(page.getByRole('heading', { name: 'Chats', level: 1 })).toBeVisible()
  await expect(page.getByRole('button', { name: /Alice/ })).toBeVisible()
  await expect(page.getByRole('button', { name: /Bob/ })).toBeVisible()
})

test('opens a conversation and shows its history', async ({ page }) => {
  await openConversation(page, 'Alice')

  await expect(page.getByText('Hey! Are we still on for tomorrow?')).toBeVisible()
  await expect(page.getByText('Yes — 10am works for me.')).toBeVisible()
  // Bob's history must not leak into Alice's conversation.
  await expect(page.getByText('Did you get a chance to look at the deploy?')).toBeHidden()
})

test('opens the contact profile from the header and comes back', async ({ page }) => {
  await openConversation(page, 'Alice')
  await profileButton(page, 'Alice').click()

  await expect(page.getByRole('heading', { name: 'Alice', level: 2 })).toBeVisible()
  await expect(page.getByText('Designing things, mostly on time.')).toBeVisible()
  await expect(page.getByText('+1 555 0101')).toBeVisible()

  await page.getByRole('button', { name: 'Back' }).click()

  await expect(page.getByText('Hey! Are we still on for tomorrow?')).toBeVisible()
})

test('sends a message and shows it in the conversation', async ({ page }) => {
  const content = uniqueText('sent from the browser')

  await openConversation(page, 'Alice')
  await send(page, content)

  await expect(page.getByText(content)).toBeVisible()
  await expect(page.getByLabel('Message')).toHaveValue('')
})

test('keeps a sent message after reloading', async ({ page }) => {
  const content = uniqueText('survives a reload')

  await openConversation(page, 'Alice')
  await send(page, content)
  await expect(page.getByText(content)).toBeVisible()

  await openConversation(page, 'Alice')

  await expect(page.getByText(content)).toBeVisible()
})

test('delivers a message to a second browser context over the socket', async ({ browser }) => {
  const content = uniqueText('realtime hello')

  const senderContext = await browser.newContext()
  const receiverContext = await browser.newContext()
  const sender = await senderContext.newPage()
  const receiver = await receiverContext.newPage()

  try {
    await openConversation(sender, 'Alice')
    await openConversation(receiver, 'Alice')

    await send(sender, content)

    // No reload on the receiver — arrival proves the WebSocket broadcast works.
    await expect(receiver.getByText(content)).toBeVisible()
  } finally {
    await senderContext.close()
    await receiverContext.close()
  }
})

test('does not deliver a message to a context in a different conversation', async ({ browser }) => {
  const content = uniqueText('stays in alice')

  const senderContext = await browser.newContext()
  const bystanderContext = await browser.newContext()
  const sender = await senderContext.newPage()
  const bystander = await bystanderContext.newPage()

  try {
    await openConversation(sender, 'Alice')
    await openConversation(bystander, 'Bob')

    await send(sender, content)
    await expect(sender.getByText(content)).toBeVisible()

    await expect(bystander.getByText(content)).toBeHidden()
  } finally {
    await senderContext.close()
    await bystanderContext.close()
  }
})
