import { useEffect, useMemo, useRef, useState } from 'react'

export const route = {
  path: '/',
  title: 'SECRET STARS — зимняя игра удачи',
  description: 'Бесплатные демо-раунды, виртуальные звёзды и зимняя коллекция SECRET STARS.',
  hydration: 'load',
}

const STORAGE_KEY = 'secret-stars-demo-v1'
const STARTING_BALANCE = 1250
const rewards = [100, 250, 50, 500, 1000, 150, 300, 75]
const collectibleItems = {
  'frost-flake': { name: 'Снежная искра', rarity: 'common', rarityLabel: 'Обычная', sellPrice: 40, description: 'Крошечный огонёк среди зимней тишины.' },
  'blue-glimmer': { name: 'Синий отблеск', rarity: 'common', rarityLabel: 'Обычная', sellPrice: 40, description: 'Холодный свет далёкой звезды.' },
  'moon-spark': { name: 'Лунная пыльца', rarity: 'rare', rarityLabel: 'Редкая', sellPrice: 120, description: 'Сияние, которое появляется лишь в полночь.' },
  'lunar-compass': { name: 'Лунный компас', rarity: 'rare', rarityLabel: 'Редкая', sellPrice: 120, description: 'Указывает путь к самой яркой звезде.' },
  'winter-lantern': { name: 'Фонарь метели', rarity: 'rare', rarityLabel: 'Редкая', sellPrice: 120, description: 'Хранит мягкое тепло даже в снегопад.' },
  'silver-wolf': { name: 'Серебряный волк', rarity: 'rare', rarityLabel: 'Редкая', sellPrice: 120, description: 'Страж заснеженного звёздного леса.' },
  'crystal-rose': { name: 'Кристальная роза', rarity: 'epic', rarityLabel: 'Эпическая', sellPrice: 220, description: 'Лепестки льда хранят свет северного сияния.' },
  'frost-owl': { name: 'Сова метели', rarity: 'epic', rarityLabel: 'Эпическая', sellPrice: 220, description: 'Ночная хранительница тайных звёзд.' },
  'aurora-feather': { name: 'Перо сияния', rarity: 'legendary', rarityLabel: 'Легендарная', sellPrice: 350, description: 'Осколок северного света в форме пера.' },
  'north-star': { name: 'Полярная звезда', rarity: 'legendary', rarityLabel: 'Легендарная', sellPrice: 350, description: 'Редкий свет, который не гаснет.' },
  'ice-crown': { name: 'Корона льда', rarity: 'legendary', rarityLabel: 'Легендарная', sellPrice: 350, description: 'Хрупкое сокровище королевы зимы.' },
  'astral-crown': { name: 'Астральная корона', rarity: 'mythic', rarityLabel: 'Мифическая', sellPrice: 700, description: 'Сияет только в легендах о первой зиме.' },
  'void-comet': { name: 'Комета бездны', rarity: 'mythic', rarityLabel: 'Мифическая', sellPrice: 700, description: 'Редчайший след звезды, прошедшей сквозь ночь.' },
}
const rarityOrder = ['common', 'rare', 'epic', 'legendary', 'mythic']
const rarityLabels = { common: 'Обычная', rare: 'Редкая', epic: 'Эпическая', legendary: 'Легендарная', mythic: 'Мифическая' }
const vipTiers = [
  { id: 'bronze', title: 'BRONZE', minXp: 0, icon: '✧', accent: 'bronze', benefits: ['Бронзовая рамка профиля', 'Бронзовый знак в профиле'] },
  { id: 'silver', title: 'SILVER', minXp: 100, icon: '☾', accent: 'silver', benefits: ['Серебряная рамка и значок', 'Серебряный акцент VIP-зала'] },
  { id: 'gold', title: 'GOLD', minXp: 300, icon: '✦', accent: 'gold', benefits: ['Золотая рамка с ореолом', 'Золотое оформление VIP-раздела'] },
  { id: 'diamond', title: 'DIAMOND', minXp: 700, icon: '◆', accent: 'diamond', benefits: ['Алмазная рамка с мягким свечением', 'Пульсирующий алмазный знак'] },
]

function getVipStatus(experience) {
  const xp = Math.max(0, Math.floor(Number(experience) || 0))
  let currentIndex = 0
  vipTiers.forEach((tier, index) => { if (xp >= tier.minXp) currentIndex = index })
  const current = vipTiers[currentIndex]
  const next = vipTiers[currentIndex + 1] || null
  const span = next ? next.minXp - current.minXp : 0
  const progress = next ? Math.max(0, Math.min(100, Math.floor(((xp - current.minXp) / span) * 100))) : 100
  return { current, next, progress, remaining: next ? Math.max(0, next.minXp - xp) : 0, xp }
}

function getVipTransition(previousXp, nextXp) {
  const from = getVipStatus(previousXp).current
  const to = getVipStatus(nextXp).current
  return from.id === to.id ? null : { fromId: from.id, toId: to.id }
}

const chestCatalog = [
  { id: 'bronze', name: 'Бронзовый', cost: 250, tone: 'bronze', subtitle: 'Первый отблеск', description: 'Небольшая находка для начала звёздной коллекции.', itemIds: ['frost-flake', 'blue-glimmer', 'moon-spark', 'crystal-rose', 'north-star'], odds: { common: 70, rare: 24, epic: 5, legendary: 1, mythic: 0 } },
  { id: 'silver', name: 'Серебряный', cost: 600, tone: 'silver', subtitle: 'Тайна лунного света', description: 'Серебряное сияние скрывает редкие зимние предметы.', itemIds: ['frost-flake', 'lunar-compass', 'winter-lantern', 'frost-owl', 'aurora-feather', 'void-comet'], odds: { common: 45, rare: 35, epic: 15, legendary: 4, mythic: 1 } },
  { id: 'gold', name: 'Золотой', cost: 1200, tone: 'gold', subtitle: 'Сокровище полярной ночи', description: 'Самый редкий сундук с легендарными звёздными находками.', itemIds: ['blue-glimmer', 'silver-wolf', 'lunar-compass', 'crystal-rose', 'frost-owl', 'ice-crown', 'north-star', 'astral-crown', 'void-comet'], odds: { common: 20, rare: 35, epic: 28, legendary: 14, mythic: 3 } },
  { id: 'streak-chest', name: 'Сундук семи звёзд', cost: 0, tone: 'gold', subtitle: 'Награда за серию входов', description: 'Бесплатный особый сундук за семь дней подряд.', itemIds: ['silver-wolf', 'lunar-compass', 'crystal-rose', 'frost-owl', 'aurora-feather', 'north-star', 'astral-crown', 'void-comet'], odds: { common: 0, rare: 35, epic: 35, legendary: 20, mythic: 10 }, isBonus: true },
]
const dailyLoginRewards = [
  { day: 1, type: 'points', points: 150, title: 'Звёздный привет', detail: '+150 демо-очков' },
  { day: 2, type: 'xp', xp: 10, title: 'Лунный опыт', detail: '+10 XP' },
  { day: 3, type: 'item', itemId: 'frost-flake', title: 'Снежная искра', detail: 'Коллекционный предмет' },
  { day: 4, type: 'points', points: 250, title: 'Золотой отблеск', detail: '+250 демо-очков' },
  { day: 5, type: 'xp', xp: 25, title: 'Северный опыт', detail: '+25 XP' },
  { day: 6, type: 'item', itemId: 'moon-spark', title: 'Лунная пыльца', detail: 'Редкий предмет коллекции' },
  { day: 7, type: 'chest', chestId: 'streak-chest', title: 'Сундук семи звёзд', detail: 'Особый бесплатный сундук' },
function makeReelItems(chest, winningItemId) {
  const fillers = chest.itemIds.filter((itemId) => itemId !== winningItemId)
  const pool = fillers.length ? fillers : chest.itemIds
  const reel = Array.from({ length: REEL_TARGET_INDEX }, (_, index) => ({
    key: `reel-${index}-${Math.random().toString(36).slice(2, 7)}`,
    itemId: pool[Math.floor(Math.random() * pool.length)],
    isWinner: false,
  }))
  reel.push({ key: `winner-${Date.now()}`, itemId: winningItemId, isWinner: true })
  for (let index = 0; index < 5; index += 1) {
    reel.push({ key: `tail-${index}-${Math.random().toString(36).slice(2, 7)}`, itemId: pool[Math.floor(Math.random() * pool.length)], isWinner: false })
  }
  return reel
}
const navItems = [
  { id: 'home', label: 'Главная', symbol: '✦' },
  { id: 'daily', label: 'День', symbol: '☼' },
  { id: 'wheel', label: 'Колесо', symbol: '◉' },
  { id: 'chests', label: 'Сундуки', symbol: '♧' },
  { id: 'collection', label: 'Коллекция', symbol: '✧' },
  { id: 'vip', label: 'VIP', symbol: '◇' },
  { id: 'profile', label: 'Профиль', symbol: '◌' },
]
const avatarChoices = [
  { id: 'star', label: 'Полярная звезда', symbol: '✦', color: 'gold' },
  { id: 'moon', label: 'Лунный свет', symbol: '☾', color: 'silver' },
  { id: 'aurora', label: 'Северное сияние', symbol: '✧', color: 'aurora' },
  { id: 'frost', label: 'Зимний кристалл', symbol: '❄', color: 'ice' },
]
const vipDailyTasks = [
  { id: 'wheel', title: 'Круг звёзд', description: 'Сделай одно вращение колеса удачи.', target: 1, rewardXp: 15, destination: 'wheel' },
  { id: 'chest', title: 'Тайная находка', description: 'Открой любой сундук дня.', target: 1, rewardXp: 25, destination: 'chests' },
  { id: 'collect', title: 'В коллекцию', description: 'Забери предмет из открытого сундука.', target: 1, rewardXp: 20, destination: 'chests' },
]
const DEFAULT_PLAYER_NAME = 'Звёздный странник'

function createDailyTasks(date = localDay()) {
  return { date, progress: Object.fromEntries(vipDailyTasks.map((task) => [task.id, 0])), claimed: [] }
}

function createDefaultDailyLogin() {
  return { lastClaimDate: '', streakDay: 0, totalClaims: 0, lastRewardSummary: '' }
}

function createDefaultPlayer() {
  return { name: DEFAULT_PLAYER_NAME, avatarId: 'star', chestsOpened: 0, wheelSpins: 0, pointsEarned: 0, experience: 0, specialChests: 0, history: [], dailyTasks: createDailyTasks(), dailyLogin: createDefaultDailyLogin() }
}

function localDay() {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

function previousLocalDay(day) {
  const [year, month, date] = day.split('-').map(Number)
  const previous = new Date(year, month - 1, date)
  previous.setDate(previous.getDate() - 1)
  return `${previous.getFullYear()}-${String(previous.getMonth() + 1).padStart(2, '0')}-${String(previous.getDate()).padStart(2, '0')}`
}

function sanitizeCollection(items) {
  if (!Array.isArray(items)) return []
  return items.slice(0, 500).filter((entry) => entry && typeof entry.id === 'string' && collectibleItems[entry.itemId]).map((entry) => ({
    id: entry.id.slice(0, 80),
    itemId: entry.itemId,
    acquiredAt: typeof entry.acquiredAt === 'string' ? entry.acquiredAt : '',
  }))
}

function sanitizeDailyTasks(raw) {
  const today = localDay()
  if (!raw || typeof raw !== 'object' || raw.date !== today) return createDailyTasks(today)
  const progress = Object.fromEntries(vipDailyTasks.map((task) => {
    const value = Number(raw.progress?.[task.id])
    return [task.id, Number.isFinite(value) ? Math.max(0, Math.min(task.target, Math.floor(value))) : 0]
  }))
  const taskIds = vipDailyTasks.map((task) => task.id)
  const claimed = Array.isArray(raw.claimed) ? raw.claimed.filter((id) => taskIds.includes(id)) : []
  return { date: today, progress, claimed: [...new Set(claimed)] }
}

function sanitizeDailyLogin(raw) {
  const source = raw && typeof raw === 'object' ? raw : {}
  const streak = Number(source.streakDay)
  const total = Number(source.totalClaims)
  return {
    lastClaimDate: typeof source.lastClaimDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(source.lastClaimDate) ? source.lastClaimDate : '',
    streakDay: Number.isFinite(streak) ? Math.max(0, Math.min(7, Math.floor(streak))) : 0,
    totalClaims: Number.isFinite(total) ? Math.max(0, Math.min(1_000_000_000, Math.floor(total))) : 0,
    lastRewardSummary: typeof source.lastRewardSummary === 'string' ? source.lastRewardSummary.slice(0, 100) : '',
  }
}

function incrementDailyTask(dailyTasks, taskId) {
  const current = sanitizeDailyTasks(dailyTasks)
  const task = vipDailyTasks.find((entry) => entry.id === taskId)
  if (!task) return current
  return { ...current, progress: { ...current.progress, [taskId]: Math.min(task.target, current.progress[taskId] + 1) } }
}

function sanitizePlayer(raw, collection, lastSpinDate, lastReward) {
  const source = raw && typeof raw === 'object' ? raw : {}
  const safeName = typeof source.name === 'string'
    ? source.name.replace(/[\u0000-\u001f\u007f]/g, '').replace(/\s+/g, ' ').trim().slice(0, 24)
    : ''
  const readCount = (key, fallback) => {
    const count = Number(source[key])
    return Number.isFinite(count) && count >= 0 ? Math.min(1_000_000_000, Math.floor(count)) : fallback
  }
  let history = Array.isArray(source.history) ? source.history.slice(0, 30).filter((entry) => entry && typeof entry === 'object').map((entry) => ({
    id: typeof entry.id === 'string' ? entry.id.slice(0, 80) : `history-${Math.random().toString(36).slice(2, 9)}`,
    type: ['wheel', 'chest', 'sale', 'task', 'daily'].includes(entry.type) ? entry.type : 'wheel',
    title: typeof entry.title === 'string' ? entry.title.slice(0, 60) : 'Действие',
    detail: typeof entry.detail === 'string' ? entry.detail.slice(0, 100) : '',
    amount: Number.isFinite(Number(entry.amount)) ? Number(entry.amount) : 0,
    xp: Number.isFinite(Number(entry.xp)) ? Math.max(0, Math.floor(Number(entry.xp))) : 0,
    createdAt: typeof entry.createdAt === 'string' ? entry.createdAt.slice(0, 40) : '',
  })) : []
  if (history.length === 0 && lastSpinDate && Number(lastReward) > 0) {
    history = [{ id: 'legacy-last-spin', type: 'wheel', title: 'Последнее известное вращение', detail: `+${lastReward} демо-очков`, amount: Number(lastReward), createdAt: `${lastSpinDate}T12:00:00.000Z` }]
  }
  return {
    name: safeName || DEFAULT_PLAYER_NAME,
    avatarId: avatarChoices.some((avatar) => avatar.id === source.avatarId) ? source.avatarId : 'star',
    chestsOpened: readCount('chestsOpened', collection.length),
    wheelSpins: readCount('wheelSpins', lastSpinDate ? 1 : 0),
    pointsEarned: readCount('pointsEarned', 0),
    experience: readCount('experience', 0),
    specialChests: readCount('specialChests', 0),
    history,
    dailyTasks: sanitizeDailyTasks(source.dailyTasks),
    dailyLogin: sanitizeDailyLogin(source.dailyLogin),
  }
}

function sanitizePendingReward(raw) {
  if (!raw || typeof raw !== 'object') return null
  const chest = chestCatalog.find((entry) => entry.id === raw.chestId)
  if (!chest || !chest.itemIds.includes(raw.itemId) || typeof raw.entryId !== 'string') return null
  const fromId = raw.vipUpgrade?.fromId
  const toId = raw.vipUpgrade?.toId
  const validUpgrade = vipTiers.some((tier) => tier.id === fromId) && vipTiers.some((tier) => tier.id === toId) && fromId !== toId
  return {
    id: typeof raw.id === 'string' ? raw.id.slice(0, 80) : `pending-${Date.now()}`,
    chestId: chest.id,
    itemId: raw.itemId,
    entryId: raw.entryId.slice(0, 80),
    openedAt: typeof raw.openedAt === 'string' ? raw.openedAt.slice(0, 40) : new Date().toISOString(),
    vipUpgrade: validUpgrade ? { fromId, toId } : null,
  }
}

function loadProgress() {
  const empty = { balance: STARTING_BALANCE, lastSpinDate: '', lastReward: null, collection: [], player: createDefaultPlayer(), pendingReward: null }
  try {
    const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || 'null')
    if (!saved || typeof saved !== 'object') return empty
    const balance = Number(saved.balance)
    const collection = sanitizeCollection(saved.collection)
    const lastSpinDate = typeof saved.lastSpinDate === 'string' ? saved.lastSpinDate : ''
    const rawReward = saved.lastReward === null || saved.lastReward === undefined ? null : Number(saved.lastReward)
    const lastReward = rawReward !== null && Number.isFinite(rawReward) ? rawReward : null
    return {
      balance: Number.isFinite(balance) ? Math.max(0, Math.min(1_000_000_000, Math.floor(balance))) : STARTING_BALANCE,
      lastSpinDate,
      lastReward,
      collection,
      player: sanitizePlayer(saved.player, collection, lastSpinDate, lastReward),
      pendingReward: sanitizePendingReward(saved.pendingReward),
    }
  } catch {
    return empty
  }
}

function persistProgress(balance, lastSpinDate, lastReward, collection, player, pendingReward = null) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ balance, lastSpinDate, lastReward, collection, player, pendingReward }))
    return true
  } catch {
    return false
  }
}

function recordPlayerAction(player, action) {
  const entry = {
    id: `action-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    type: action.type,
    title: action.title,
    detail: action.detail,
    amount: action.amount || 0,
    xp: Math.max(0, Math.floor(Number(action.xp) || 0)),
    createdAt: new Date().toISOString(),
  }
  return { ...player, history: [entry, ...player.history].slice(0, 30) }
}

function applyDailyLoginReward(progress) {
  const today = localDay()
  const dailyLogin = sanitizeDailyLogin(progress.player.dailyLogin)
  if (dailyLogin.lastClaimDate === today) return { progress, reward: null, saved: true, vipUpgrade: null }

  const nextDay = dailyLogin.lastClaimDate === previousLocalDay(today) ? (dailyLogin.streakDay % 7) + 1 : 1
  const reward = dailyLoginRewards[nextDay - 1]
  const item = reward.itemId ? collectibleItems[reward.itemId] : null
  const summary = reward.type === 'points' ? `+${reward.points} демо-очков` : reward.type === 'xp' ? `+${reward.xp} XP` : reward.type === 'item' ? `Предмет: ${item?.name}` : 'Особый сундук добавлен в награды'
  const todayStamp = new Date().toISOString()
  const nextCollection = reward.itemId ? sanitizeCollection([
    { id: `daily-${today}-${reward.itemId}`, itemId: reward.itemId, acquiredAt: todayStamp },
    ...progress.collection,
  ]) : progress.collection
  const nextBalance = Math.min(1_000_000_000, progress.balance + (reward.points || 0))
  const nextPlayer = recordPlayerAction({
    ...progress.player,
    experience: progress.player.experience + (reward.xp || 0),
    pointsEarned: progress.player.pointsEarned + (reward.points || 0),
    specialChests: Math.min(1_000_000, progress.player.specialChests + (reward.type === 'chest' ? 1 : 0)),
    dailyLogin: { lastClaimDate: today, streakDay: nextDay, totalClaims: dailyLogin.totalClaims + 1, lastRewardSummary: summary },
  }, { type: 'daily', title: `Награда за вход · день ${nextDay}`, detail: summary, amount: reward.points || 0, xp: reward.xp || 0 })
  const vipUpgrade = getVipTransition(progress.player.experience, nextPlayer.experience)
  const saved = persistProgress(nextBalance, progress.lastSpinDate, progress.lastReward, nextCollection, nextPlayer, progress.pendingReward)
  return {
    progress: { ...progress, balance: nextBalance, collection: nextCollection, player: nextPlayer },
    reward: { ...reward, day: nextDay, summary },
    saved,
    vipUpgrade,
  }
}

function formatHistoryDate(value) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Ранее'
  return new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(date)
}

function playChestSound() {
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext
    if (!AudioContextClass) return
    const context = new AudioContextClass()
    const oscillator = context.createOscillator()
    const gain = context.createGain()
    const now = context.currentTime
    oscillator.type = 'sine'
    oscillator.frequency.setValueAtTime(185, now)
    oscillator.frequency.exponentialRampToValueAtTime(520, now + 0.42)
    oscillator.frequency.exponentialRampToValueAtTime(390, now + 1.05)
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.exponentialRampToValueAtTime(0.07, now + 0.09)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.2)
    oscillator.connect(gain)
    gain.connect(context.destination)
    oscillator.start(now)
    oscillator.stop(now + 1.22)
    oscillator.onended = () => context.close()
  } catch {
    // Some browsers disable sound until the visitor allows audio playback.
  }
}

function StarMark({ size = 22 }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none">
      <path d="M12 1.8 14.7 9.3 22.2 12l-7.5 2.7L12 22.2l-2.7-7.5L1.8 12l7.5-2.7L12 1.8Z" fill="currentColor" />
      <circle cx="18.8" cy="5.2" r="1.2" fill="currentColor" opacity=".7" />
    </svg>
  )
}

function Snowflake({ className = '' }) {
  return <span aria-hidden="true" className={`snowflake ${className}`}>✳</span>
}

function ChestIllustration({ tone }) {
  const colors = {
    bronze: ['#b97645', '#5e3829', '#e1ad72'],
    silver: ['#d7e0e7', '#536575', '#f3f5ef'],
    gold: ['#efcf7e', '#71582b', '#fff0b5'],
  }[tone]
  const gradientId = `chest-gradient-${tone}`
  return (
    <svg className="chest-illustration" viewBox="0 0 180 150" role="img" aria-label="Иллюстрация зимнего сундука">
      <defs><linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1"><stop stopColor={colors[0]} /><stop offset="1" stopColor={colors[1]} /></linearGradient></defs>
      <ellipse cx="90" cy="132" rx="61" ry="9" fill="#050a12" opacity=".45" />
      <path d="M39 64c0-24 23-40 51-40s51 16 51 40v16H39V64Z" fill={`url(#${gradientId})`} stroke={colors[2]} strokeWidth="2" />
      <path d="M35 71h110v49c0 5-4 9-9 9H44c-5 0-9-4-9-9V71Z" fill={`url(#${gradientId})`} stroke={colors[2]} strokeWidth="2" />
      <path d="M47 73v49M133 73v49M35 88h110" stroke={colors[2]} strokeOpacity=".65" strokeWidth="3" />
      <path d="M81 71h18v29H81z" rx="3" fill={colors[2]} />
      <path d="M86 80h8v11h-8z" fill="#18202a" />
      <circle cx="90" cy="53" r="11" fill="#132131" stroke={colors[2]} strokeWidth="1.5" />
      <path d="m90 45 2.4 6.1 6.1 2.4-6.1 2.4-2.4 6.1-2.4-6.1-6.1-2.4 6.1-2.4L90 45Z" fill={colors[2]} />
      <path d="M22 44h3m-1.5-1.5v3M155 34h4m-2-2v4M153 104h3m-1.5-1.5v3" stroke="#e9d49c" strokeWidth="1.5" strokeLinecap="round" opacity=".8" />
    </svg>
  )
}

function ItemIllustration({ itemId, size = 94 }) {
  const item = collectibleItems[itemId]
  const color = { common: '#d2c49d', rare: '#b8cfe1', epic: '#c49ee8', legendary: '#f1d278', mythic: '#efa6d5' }[item?.rarity] || '#d2c49d'
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true" className={`item-illustration rarity-${item?.rarity || 'common'}`}>
      <circle cx="50" cy="50" r="38" fill="rgba(255,255,255,.025)" stroke={color} strokeOpacity=".45" />
      <circle cx="50" cy="50" r="29" fill="rgba(9,19,31,.65)" stroke={color} strokeOpacity=".3" />
      <path d="M50 20 57.5 42.5 80 50l-22.5 7.5L50 80l-7.5-22.5L20 50l22.5-7.5L50 20Z" fill={color} />
      <circle cx="50" cy="50" r="5" fill="#fff3ce" />
      <path d="M73 24 75 30l6 2-6 2-2 6-2-6-6-2 6-2 2-6Z" fill="#fff0c4" opacity=".85" />
    </svg>
  )
}

export default function HomePage() {
  const [tab, setTab] = useState('home')
  const [balance, setBalance] = useState(STARTING_BALANCE)
  const [lastSpinDate, setLastSpinDate] = useState('')
  const [lastReward, setLastReward] = useState(null)
  const [collection, setCollection] = useState([])
  const [player, setPlayer] = useState(createDefaultPlayer)
  const [editingName, setEditingName] = useState(false)
  const [nameDraft, setNameDraft] = useState(DEFAULT_PLAYER_NAME)
  const [profileMessage, setProfileMessage] = useState('')
  const [vipMessage, setVipMessage] = useState('')
  const [vipUpgrade, setVipUpgrade] = useState(null)
  const [loaded, setLoaded] = useState(false)
  const [spinning, setSpinning] = useState(false)
  const [openingChest, setOpeningChest] = useState('')
  const [pendingReward, setPendingReward] = useState(null)
  const [openingPhase, setOpeningPhase] = useState('rolling')
  const [reelItems, setReelItems] = useState([])
  const [reelOffset, setReelOffset] = useState(0)
  const [reelAnimating, setReelAnimating] = useState(false)
  const [soundEnabled, setSoundEnabled] = useState(true)
  const reelViewportRef = useRef(null)
  const reelTrackRef = useRef(null)
  const claimLock = useRef(false)
  const taskClaimLock = useRef(false)
  const [chestPrize, setChestPrize] = useState(null)
  const [collectionFilter, setCollectionFilter] = useState('all')
  const [pendingSaleId, setPendingSaleId] = useState('')
  const saleLock = useRef(false)
  const [wheelRotation, setWheelRotation] = useState(0)
  const [notice, setNotice] = useState('')
  const [modal, setModal] = useState('')

  const today = localDay()
  const alreadySpun = lastSpinDate === today
  const formattedBalance = useMemo(() => new Intl.NumberFormat('ru-RU').format(balance), [balance])
  const playerLevel = Math.min(99, Math.floor(player.experience / 100) + 1)
  const levelProgress = player.experience % 100
  const vipStatus = getVipStatus(player.experience)
  const selectedAvatar = avatarChoices.find((avatar) => avatar.id === player.avatarId) || avatarChoices[0]
  const vipUpgradeFrom = vipUpgrade ? vipTiers.find((tier) => tier.id === vipUpgrade.fromId) : null
  const vipUpgradeTo = vipUpgrade ? vipTiers.find((tier) => tier.id === vipUpgrade.toId) : null

  useEffect(() => {
    const storedProgress = loadProgress()
    const dailyClaim = applyDailyLoginReward(storedProgress)
    const progress = dailyClaim.progress
    if (dailyClaim.vipUpgrade) setVipUpgrade(dailyClaim.vipUpgrade)
    setBalance(progress.balance)
    setLastSpinDate(progress.lastSpinDate)
    setLastReward(progress.lastReward)
    setCollection(progress.collection)
    setPlayer(progress.player)
    setNameDraft(progress.player.name)
    if (progress.pendingReward) {
      const pendingChest = chestCatalog.find((chest) => chest.id === progress.pendingReward.chestId)
      setPendingReward(progress.pendingReward)
      setOpeningChest(progress.pendingReward.chestId)
      setOpeningPhase('won')
      if (pendingChest) setReelItems(makeReelItems(pendingChest, progress.pendingReward.itemId))
    }
    setLoaded(true)
  }, [])

  useEffect(() => {
    if (!pendingReward || reelItems.length === 0) return undefined
    let firstFrame = 0
    let secondFrame = 0
    let finishTimer = 0
    const phase = openingPhase
    firstFrame = window.requestAnimationFrame(() => {
      const viewport = reelViewportRef.current
      const track = reelTrackRef.current
      const target = track?.querySelector('[data-reel-winner="true"]')
      if (!viewport || !track || !target) {
        if (phase === 'rolling') setOpeningPhase('won')
        return
      }
      const viewportRect = viewport.getBoundingClientRect()
      const trackRect = track.getBoundingClientRect()
      const targetRect = target.getBoundingClientRect()
      const targetCenter = targetRect.left - trackRect.left + targetRect.width / 2
      const finalOffset = viewportRect.width / 2 - targetCenter
      const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

      if (phase === 'rolling' && !reduceMotion) {
        setReelAnimating(false)
        setReelOffset(0)
        secondFrame = window.requestAnimationFrame(() => {
          secondFrame = window.requestAnimationFrame(() => {
            setReelAnimating(true)
            setReelOffset(finalOffset)
          })
        })
        finishTimer = window.setTimeout(() => setOpeningPhase('won'), REEL_DURATION_MS)
      } else {
        setReelAnimating(false)
        setReelOffset(finalOffset)
        if (phase === 'rolling') setOpeningPhase('won')
      }
    })
    return () => {
      window.cancelAnimationFrame(firstFrame)
      window.cancelAnimationFrame(secondFrame)
      window.clearTimeout(finishTimer)
    }
  }, [pendingReward?.id, openingPhase, reelItems.length])

  function startSpin() {
    if (!loaded || spinning || openingChest || alreadySpun) return
    const selectedIndex = Math.floor(Math.random() * rewards.length)
    const reward = rewards[selectedIndex]
    const stopAt = (360 - selectedIndex * 45) % 360
    const currentAngle = ((wheelRotation % 360) + 360) % 360
    const targetAngle = wheelRotation + 6 * 360 + ((stopAt - currentAngle + 360) % 360)
    setWheelRotation(targetAngle)
    setSpinning(true)
    setNotice('')

    window.setTimeout(() => {
      const nextBalance = balance + reward
      const spinDate = localDay()
      const nextPlayer = recordPlayerAction({
        ...player,
        wheelSpins: player.wheelSpins + 1,
        pointsEarned: player.pointsEarned + reward,
        experience: player.experience + 10,
        dailyTasks: incrementDailyTask(player.dailyTasks, 'wheel'),
      }, { type: 'wheel', title: 'Колесо удачи', detail: `+${new Intl.NumberFormat('ru-RU').format(reward)} демо-очков`, amount: reward, xp: 10 })
      setBalance(nextBalance)
      setLastSpinDate(spinDate)
      setLastReward(reward)
      setPlayer(nextPlayer)
      const tierChange = getVipTransition(player.experience, nextPlayer.experience)
      if (tierChange) setVipUpgrade(tierChange)
      setSpinning(false)
      setNotice(`Тебе выпало +${new Intl.NumberFormat('ru-RU').format(reward)} демо-очков. Они добавлены к балансу.`)
      if (!persistProgress(nextBalance, spinDate, reward, collection, nextPlayer)) {
        setNotice('Награда получена, но браузер не сохранил прогресс. Он останется до закрытия страницы.')
      }
    }, 3900)
  }

  function openChest(chest) {
    if (!loaded || spinning || openingChest || pendingReward || balance < chest.cost || (chest.isBonus && player.specialChests < 1)) return
    const itemId = pickChestReward(chest)
    const item = collectibleItems[itemId]
    const openedAt = new Date().toISOString()
    const pending = {
      id: `roll-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      chestId: chest.id,
      itemId,
      entryId: `item-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      openedAt,
    }
    const nextBalance = balance - chest.cost
    const nextPlayer = recordPlayerAction({
      ...player,
      chestsOpened: player.chestsOpened + 1,
      specialChests: chest.isBonus ? Math.max(0, player.specialChests - 1) : player.specialChests,
      experience: player.experience + 25,
      dailyTasks: incrementDailyTask(player.dailyTasks, 'chest'),
    }, { type: 'chest', title: `Открыт сундук «${chest.name}»`, detail: chest.isBonus ? `${item.name} · бесплатная серия` : `${item.name} · −${chest.cost} демо-очков`, amount: chest.isBonus ? 0 : -chest.cost, xp: 25 })
    pending.vipUpgrade = getVipTransition(player.experience, nextPlayer.experience)
    const saved = persistProgress(nextBalance, lastSpinDate, lastReward, collection, nextPlayer, pending)

    setBalance(nextBalance)
    setPlayer(nextPlayer)
    setOpeningChest(chest.id)
    setPendingReward(pending)
    setReelItems(makeReelItems(chest, itemId))
    setReelOffset(0)
    setReelAnimating(false)
    setOpeningPhase('rolling')
    setNotice(saved ? '' : 'Прогресс не удалось записать в браузер; не закрывай страницу до получения предмета.')
    if (soundEnabled) playChestSound()
  }

  function claimChestReward() {
    if (!pendingReward || claimLock.current) return
    claimLock.current = true
    const alreadyClaimed = collection.some((entry) => entry.id === pendingReward.entryId)
    const nextCollection = alreadyClaimed ? collection : sanitizeCollection([
      { id: pendingReward.entryId, itemId: pendingReward.itemId, acquiredAt: pendingReward.openedAt },
      ...collection,
    ])
    const nextPlayer = alreadyClaimed ? player : { ...player, dailyTasks: incrementDailyTask(player.dailyTasks, 'collect') }
    const saved = persistProgress(balance, lastSpinDate, lastReward, nextCollection, nextPlayer, null)
    setCollection(nextCollection)
    setPlayer(nextPlayer)
    setPendingReward(null)
    setOpeningChest('')
    setReelAnimating(false)
    setReelOffset(0)
    setTab('collection')
    setNotice(saved ? `Предмет «${collectibleItems[pendingReward.itemId]?.name}» добавлен в коллекцию.` : 'Предмет получен, но браузер не сохранил изменения.')
    if (pendingReward.vipUpgrade) window.setTimeout(() => setVipUpgrade(pendingReward.vipUpgrade), 240)
    claimLock.current = false
  }

  function requestSale(entry) {
    if (!entry || !collectibleItems[entry.itemId] || saleLock.current) return
    setPendingSaleId(entry.id)
    setModal('sale-confirm')
  }

  function confirmSale() {
    if (saleLock.current) return
    saleLock.current = true
    const entry = collection.find((item) => item.id === pendingSaleId)
    const details = entry ? collectibleItems[entry.itemId] : null
    if (!entry || !details) {
      setPendingSaleId('')
      setModal('')
      saleLock.current = false
      return
    }

    const nextCollection = collection.filter((item) => item.id !== entry.id)
    if (nextCollection.length === collection.length) {
      setPendingSaleId('')
      setModal('')
      saleLock.current = false
      return
    }

    const nextBalance = Math.min(1_000_000_000, balance + details.sellPrice)
    const nextPlayer = recordPlayerAction({
      ...player,
      pointsEarned: player.pointsEarned + details.sellPrice,
      experience: player.experience + 5,
    }, { type: 'sale', title: `Продан предмет «${details.name}»`, detail: `+${details.sellPrice} демо-очков`, amount: details.sellPrice, xp: 5 })
    const saved = persistProgress(nextBalance, lastSpinDate, lastReward, nextCollection, nextPlayer)
    const tierChange = getVipTransition(player.experience, nextPlayer.experience)
    setBalance(nextBalance)
    setCollection(nextCollection)
    setPlayer(nextPlayer)
    if (tierChange) setVipUpgrade(tierChange)
    setPendingSaleId('')
    setModal('')
    setNotice(saved
      ? `«${details.name}» продан за ${details.sellPrice} демо-очков.`
      : `«${details.name}» продан, но браузер не сохранил изменения.`)
    saleLock.current = false
  }

  function closeModal() {
    setModal('')
    setPendingSaleId('')
  }

  function claimVipTask(taskId) {
    if (taskClaimLock.current) return
    const task = vipDailyTasks.find((entry) => entry.id === taskId)
    const currentTasks = sanitizeDailyTasks(player.dailyTasks)
    if (!task || currentTasks.claimed.includes(taskId) || currentTasks.progress[taskId] < task.target) return
    taskClaimLock.current = true
    const nextTasks = { ...currentTasks, claimed: [...currentTasks.claimed, taskId] }
    const nextPlayer = recordPlayerAction({
      ...player,
      experience: player.experience + task.rewardXp,
      dailyTasks: nextTasks,
    }, { type: 'task', title: `Выполнено VIP-задание «${task.title}»`, detail: `Награда за задание · +${task.rewardXp} XP`, amount: 0, xp: task.rewardXp })
    const saved = persistProgress(balance, lastSpinDate, lastReward, collection, nextPlayer, pendingReward)
    const tierChange = getVipTransition(player.experience, nextPlayer.experience)
    setPlayer(nextPlayer)
    if (tierChange) setVipUpgrade(tierChange)
    setVipMessage(saved ? `Задание выполнено: +${task.rewardXp} XP.` : 'XP начислен, но браузер не смог сохранить прогресс.')
    taskClaimLock.current = false
  }

  function savePlayerChanges(nextPlayer, message) {
    setPlayer(nextPlayer)
    const saved = persistProgress(balance, lastSpinDate, lastReward, collection, nextPlayer)
    setProfileMessage(saved ? message : 'Изменение применено, но браузер не смог сохранить его на этом устройстве.')
  }

  function savePlayerName(event) {
    event.preventDefault()
    const cleanName = nameDraft.replace(/[\u0000-\u001f\u007f]/g, '').replace(/\s+/g, ' ').trim().slice(0, 24)
    if (!cleanName) {
      setProfileMessage('Введите имя длиной от 1 до 24 символов.')
      return
    }
    savePlayerChanges({ ...player, name: cleanName }, 'Имя сохранено.')
    setNameDraft(cleanName)
    setEditingName(false)
  }

  function chooseAvatar(avatarId) {
    if (!avatarChoices.some((avatar) => avatar.id === avatarId) || avatarId === player.avatarId) return
    savePlayerChanges({ ...player, avatarId }, 'Аватар обновлён.')
  }

  function resetProgress() {
    const preservedDailyLogin = player.dailyLogin
    const preservedSpecialChests = player.specialChests
    try {
      window.localStorage.removeItem(STORAGE_KEY)
    } catch {
      // The visible progress is still reset for this session if storage is unavailable.
    }
    setBalance(STARTING_BALANCE)
    setLastSpinDate('')
    setLastReward(null)
    setCollection([])
    const resetPlayer = createDefaultPlayer()
    resetPlayer.dailyLogin = preservedDailyLogin
    resetPlayer.specialChests = preservedSpecialChests
    setPlayer(resetPlayer)
    persistProgress(STARTING_BALANCE, '', null, [], resetPlayer, null)
    setNameDraft(DEFAULT_PLAYER_NAME)
    setEditingName(false)
    setProfileMessage('')
    setVipMessage('')
    setVipUpgrade(null)
    setPendingReward(null)
    setOpeningChest('')
    setReelItems([])
    setReelOffset(0)
    setReelAnimating(false)
    setChestPrize(null)
    setWheelRotation(0)
    setNotice('Демо-прогресс сброшен. Начальный баланс восстановлен.')
    setModal('')
    setTab('home')
  }

  function selectTab(nextTab) {
    setTab(nextTab)
    setNotice('')
  }

  const comingSoon = navItems.find((item) => item.id === tab)
  const prizeItem = chestPrize ? collectibleItems[chestPrize.itemId] : null
  const activeChest = pendingReward ? chestCatalog.find((chest) => chest.id === pendingReward.chestId) : null
  const reelWinner = pendingReward ? collectibleItems[pendingReward.itemId] : null
  const pendingSale = collection.find((entry) => entry.id === pendingSaleId)
  const pendingSaleItem = pendingSale ? collectibleItems[pendingSale.itemId] : null
  const collectionFilters = [
    { id: 'all', label: 'Все' },
    { id: 'common', label: 'Обычные' },
    { id: 'rare', label: 'Редкие' },
    { id: 'epic', label: 'Эпические' },
    { id: 'legendary', label: 'Легендарные' },
    { id: 'mythic', label: 'Мифические' },
  ]
  const filteredCollection = collectionFilter === 'all'
    ? collection
    : collection.filter((entry) => collectibleItems[entry.itemId]?.rarity === collectionFilter)
  const dailyTaskState = sanitizeDailyTasks(player.dailyTasks)
  const xpHistory = player.history.filter((activity) => activity.xp > 0).slice(0, 10)

  return (
    <main className="app-stage">
      <div className="ambient ambient-one" aria-hidden="true" />
      <div className="ambient ambient-two" aria-hidden="true" />
      <div className="starfield" aria-hidden="true" />
      <Snowflake className="snowflake-one" />
      <Snowflake className="snowflake-two" />
      <Snowflake className="snowflake-three" />

      <div className="app-shell">
        <header className="topbar">
          <button className="brand-lockup" type="button" onClick={() => selectTab('home')} aria-label="SECRET STARS — на главную">
            <span className="brand-mark"><StarMark size={20} /></span>
            <span className="brand-name">SECRET <b>STARS</b><small>ЗИМНЯЯ ИСТОРИЯ</small></span>
          </button>
          <button className={`avatar-button vip-mini-${vipStatus.current.id}`} type="button" disabled={spinning || Boolean(openingChest)} onClick={() => selectTab('profile')} aria-label="Открыть профиль">
            <span className={`avatar-glyph avatar-${selectedAvatar.color}`} aria-hidden="true">{selectedAvatar.symbol}</span><i aria-hidden="true" />
          </button>
        </header>

        {tab === 'home' && (
          <section className="home-view" aria-labelledby="home-title">
            <div className="season-line"><span className="season-dot" /> СЕЗОН 01 <span className="season-divider">/</span> ТИХАЯ ЗИМА</div>
            <div className="daily-login-banner">
              <span className="daily-login-icon" aria-hidden="true">☼</span>
              <div><span>ЕЖЕДНЕВНЫЙ ВХОД · {loaded ? `ДЕНЬ ${player.dailyLogin.streakDay || 1} / 7` : 'ЗАГРУЗКА'}</span><strong>{loaded ? player.dailyLogin.lastRewardSummary || 'Награда будет начислена при входе' : 'Проверяем награду…'}</strong></div>
              <button type="button" onClick={() => selectTab('daily')} aria-label="Открыть календарь наград">7 дней <b aria-hidden="true">↗</b></button>
            </div>
            <div className="hero-copy">
              <p className="eyebrow">ТВОЯ ЗВЁЗДНАЯ ПАУЗА</p>
              <h1 id="home-title">Удача любит<br /><em>тишину.</em></h1>
              <p className="hero-description">Загляни в зимнюю историю и забери свою звезду дня.</p>
            </div>

            <div className="balance-card">
              <div className="balance-glow" aria-hidden="true" />
              <div className="balance-label">ТВОЙ ДЕМО-БАЛАНС <span className="info-dot" title="Демо-очки не имеют денежной ценности">i</span></div>
              <div className="balance-row"><span className="balance-value">{loaded ? formattedBalance : '—'}</span><span className="balance-star"><StarMark size={22} /></span></div>
              <div className="balance-foot"><span>✦</span> только виртуальные очки <button type="button" onClick={() => setModal('about')}>Подробнее</button></div>
            </div>

            <div className="daily-card">
              <div className="daily-art" aria-hidden="true">
                <div className="orbit orbit-a" /><div className="orbit orbit-b" />
                <span className="daily-star"><StarMark size={54} /></span>
                <span className="tiny-spark spark-a">✦</span><span className="tiny-spark spark-b">✧</span>
              </div>
              <div className="daily-copy">
                <span className="card-kicker">ОДНА ПОПЫТКА В ДЕНЬ</span>
                <h2>Колесо удачи</h2>
                <p>{alreadySpun ? 'Твоя звезда уже выбрана. Возвращайся завтра.' : 'Прокрути и получи случайную награду в демо-очках.'}</p>
                <button className="gold-button" type="button" onClick={() => selectTab('wheel')}>
                  {alreadySpun ? 'Посмотреть результат' : 'Крутить колесо'} <span aria-hidden="true">↗</span>
                </button>
              </div>
              <span className="daily-corner" aria-hidden="true">01</span>
            </div>

            <div className="home-note"><span aria-hidden="true">✧</span><p>Игра бесплатная: без платежей, ставок и вывода денег. Все очки — только для демо.</p></div>
          </section>
        )}

        {tab === 'daily' && (
          <section className="daily-page" aria-labelledby="daily-title">
            <header className="daily-page-heading"><p className="eyebrow">СЕРИЯ ЗВЁЗДНЫХ ВХОДОВ</p><h1 id="daily-title">Награды <em>дня</em></h1><p>Заглядывай раз в день: награда начисляется автоматически и не повторяется в один календарный день.</p></header>
            <div className="daily-streak-card"><span className="daily-streak-symbol" aria-hidden="true">☼</span><div><span>ТЕКУЩАЯ СЕРИЯ</span><b>{player.dailyLogin.streakDay} <small>из 7 дней</small></b></div><div className="daily-claims-total"><span>ВСЕГО ВХОДОВ</span><b>{player.dailyLogin.totalClaims}</b></div></div>
            <div className="daily-calendar-heading"><h2>Календарь недели</h2><span>{player.dailyLogin.lastClaimDate === today ? 'Сегодня получено' : 'Награда при входе'}</span></div>
            <div className="daily-calendar-grid">
              {dailyLoginRewards.map((reward) => {
                const isClaimed = player.dailyLogin.lastClaimDate === today && reward.day <= player.dailyLogin.streakDay
                const isToday = isClaimed && reward.day === player.dailyLogin.streakDay
                const rewardText = reward.type === 'points' ? `+${reward.points} ✦` : reward.type === 'xp' ? `+${reward.xp} XP` : reward.type === 'item' ? collectibleItems[reward.itemId]?.name : 'Особый сундук'
                return (
                  <article key={reward.day} className={`daily-day-card ${isClaimed ? 'is-claimed' : ''} ${isToday ? 'is-today' : ''} ${reward.day === 7 ? 'is-special-day' : ''}`}>
                    <div className="daily-day-top"><span>ДЕНЬ</span><b>{String(reward.day).padStart(2, '0')}</b></div>
                    <div className="daily-day-icon" aria-hidden="true">{reward.type === 'points' ? '✦' : reward.type === 'xp' ? '✧' : reward.type === 'item' ? '❄' : '♧'}</div>
                    <strong>{reward.title}</strong>
                    <span className="daily-day-reward">{rewardText}</span>
                    <span className="daily-day-status">{isClaimed ? '✓ Получено' : 'Закрыто'}</span>
                  </article>
                )
              })}
            </div>
            <p className="daily-calendar-note">Если пропустить день, серия начинается снова с первого дня. Очки, XP и предметы сохраняются в этом браузере.</p>

            <section className="daily-special-chest" aria-labelledby="special-chest-title">
              <div className="daily-special-art" aria-hidden="true"><ChestIllustration tone="gold" /></div>
              <div className="daily-special-copy"><span className="eyebrow">СЕМЬ ДНЕЙ ПОДРЯД</span><h2 id="special-chest-title">Сундук семи звёзд</h2><p>Бесплатный сундук с шансом на редкие и мифические находки.</p><div className="daily-special-count">ДОСТУПНО: <b>{player.specialChests}</b></div>
                <div className="daily-special-odds">{rarityOrder.map((rarity) => <span key={rarity} className={`rarity-${rarity}`}><i>{({ common: 'Обыч.', rare: 'Редк.', epic: 'Эпик', legendary: 'Легенд.', mythic: 'Миф.' })[rarity]}</i><b>{chestCatalog.find((chest) => chest.id === 'streak-chest').odds[rarity]}%</b></span>)}</div>
                <details className="daily-special-items"><summary>Шансы каждого предмета</summary><ul>{chestCatalog.find((chest) => chest.id === 'streak-chest').itemIds.map((itemId) => <li key={itemId}><span>{collectibleItems[itemId].name}</span><b>{getItemChance(chestCatalog.find((chest) => chest.id === 'streak-chest'), itemId)}%</b></li>)}</ul></details>
                {player.specialChests > 0 ? <button className="gold-button daily-open-bonus" type="button" disabled={Boolean(openingChest) || spinning} onClick={() => openChest(chestCatalog.find((chest) => chest.id === 'streak-chest'))}>Открыть бесплатно <span aria-hidden="true">✦</span></button> : <span className="daily-special-locked">Получишь на 7-й день серии</span>}
              </div>
            </section>

            <section className="daily-history" aria-labelledby="daily-history-title"><div className="daily-calendar-heading"><h2 id="daily-history-title">История наград</h2><span>последние 7</span></div>
              {player.history.filter((entry) => entry.type === 'daily').slice(0, 7).length > 0 ? <ol className="daily-history-list">{player.history.filter((entry) => entry.type === 'daily').slice(0, 7).map((entry) => <li key={entry.id}><span aria-hidden="true">☼</span><div><strong>{entry.title}</strong><small>{entry.detail}</small></div><time>{entry.createdAt ? formatHistoryDate(entry.createdAt) : 'Ранее'}</time></li>)}</ol> : <div className="daily-history-empty">Твои полученные награды появятся здесь.</div>}
            </section>
            <p className="daily-safety-note">Все награды виртуальные. Нет денежных ставок, покупок или выплат.</p>
          </section>
        )}

        {tab === 'wheel' && (
          <section className="wheel-view" aria-labelledby="wheel-title">
            <button className="back-link" type="button" onClick={() => selectTab('home')}><span aria-hidden="true">←</span> На главную</button>
            <div className="wheel-heading">
              <p className="eyebrow">ТВОЯ ЗВЕЗДА ДНЯ</p>
              <h1 id="wheel-title">Колесо <em>удачи</em></h1>
              <p>Одна бесплатная попытка. Никаких ставок — только демо-награда.</p>
            </div>
            <div className={`wheel-wrap ${spinning ? 'is-spinning' : ''}`}>
              <div className="wheel-pointer" aria-hidden="true" />
              <div className="wheel-rim"><div className="wheel-face" style={{ transform: `rotate(${wheelRotation}deg)` }}>
                {rewards.map((value, index) => <span key={`${value}-${index}`} className="wheel-label" style={{ transform: `rotate(${index * 45 + 22.5}deg)` }}><b>{value.toLocaleString('ru-RU')}</b></span>)}
                <span className="wheel-hub"><StarMark size={28} /></span>
              </div></div>
              <div className="wheel-base" aria-hidden="true"><span /><span /><span /></div>
            </div>
            <div className="wheel-prize-list"><span>ВОЗМОЖНЫЕ ДЕМО-НАГРАДЫ</span><b>50 — 1 000 <i>✦</i></b></div>
            <button className={`gold-button spin-button ${spinning ? 'button-busy' : ''}`} type="button" onClick={startSpin} disabled={!loaded || spinning || Boolean(openingChest) || alreadySpun}>
              {spinning ? <><span className="button-spinner" /> Колесо вращается…</> : alreadySpun ? 'Попытка использована' : loaded ? 'Крутить бесплатно' : 'Загружаем…'}
            </button>
            <p className="spin-footnote">{alreadySpun ? 'Следующая бесплатная попытка — завтра.' : 'Награда случайна и не обменивается на деньги.'}</p>
            <div className="result-message" aria-live="polite">{notice || (alreadySpun && lastReward ? `Сегодня выпало +${lastReward.toLocaleString('ru-RU')} демо-очков.` : '')}</div>
          </section>
        )}

        {tab === 'chests' && (
          <section className="chests-view" aria-labelledby="chests-title">
            <div className="chests-heading">
              <p className="eyebrow">СОКРОВИЩА СЕВЕРНОЙ НОЧИ</p>
              <h1 id="chests-title">Тайные <em>сундуки</em></h1>
              <p>Открой сундук за демо-очки и получи случайный предмет для коллекции.</p>
            </div>
            <div className="chest-balance-strip"><span>ТВОЙ ДЕМО-БАЛАНС</span><b>{loaded ? formattedBalance : '—'} <i>✦</i></b></div>
            <div className="chest-grid">
              {chestCatalog.filter((chest) => !chest.isBonus).map((chest) => {
                const enoughPoints = balance >= chest.cost
                const shortage = chest.cost - balance
                const isOpening = openingChest === chest.id
                return (
                  <article className={`chest-card tone-${chest.tone}`} key={chest.id}>
                    <div className="chest-art-panel">
                      <span className="chest-index">{chest.id === 'bronze' ? 'I' : chest.id === 'silver' ? 'II' : 'III'}</span>
                      <div className="chest-aura" aria-hidden="true" />
                      <ChestIllustration tone={chest.tone} />
                      <span className="chest-stars" aria-hidden="true">✦　✧　✦</span>
                    </div>
                    <div className="chest-card-copy">
                      <span className="chest-subtitle">{chest.subtitle}</span>
                      <h2>{chest.name}</h2>
                      <p>{chest.description}</p>
                      <div className="chest-odds" aria-label="Вероятности выпадения по редкости">
                        <span className="chest-odds-title">ШАНСЫ ВЫПАДЕНИЯ</span>
                        <div className="chest-odds-grid">
                          {rarityOrder.map((rarity) => <span className={`chest-odds-chip rarity-${rarity}`} style={{ opacity: chest.odds[rarity] === 0 ? 0.46 : 1 }} key={rarity} title={rarityLabels[rarity]}><i>{({ common: 'Обыч.', rare: 'Редк.', epic: 'Эпик', legendary: 'Легенд.', mythic: 'Миф.' })[rarity]}</i><b>{chest.odds[rarity]}%</b></span>)}
                        </div>
                      </div>
                      <details className="chest-item-odds">
                        <summary>Точные шансы предметов</summary>
                        <ul>{chest.itemIds.map((itemId) => <li key={itemId}><span>{collectibleItems[itemId].name}</span><b>{getItemChance(chest, itemId)}%</b></li>)}</ul>
                      </details>
                      <div className="chest-price"><span>ЦЕНА</span><b>{chest.cost.toLocaleString('ru-RU')} <i>✦</i></b></div>
                      <button className="gold-button chest-open-button" type="button" disabled={!loaded || spinning || Boolean(openingChest) || !enoughPoints} onClick={() => openChest(chest)}>
                        {isOpening ? <><span className="button-spinner" /> Сундук открывается…</> : !enoughPoints ? 'Недостаточно очков' : 'Открыть сундук'}
                      </button>
                      {!enoughPoints && <div className="chest-shortage">Не хватает {shortage.toLocaleString('ru-RU')} ✦ <button type="button" onClick={() => selectTab('wheel')}>К колесу за очками</button></div>}
                    </div>
                  </article>
                )
              })}
            </div>
            <p className="chest-safety-note"><span>✧</span> Все цены и предметы виртуальные. Никаких платежей и выплат.</p>
            <div className="chest-status" aria-live="polite">{notice}</div>
          </section>
        )}

        {tab === 'collection' && (
          <section className="collection-view" aria-labelledby="collection-title">
            <div className="collection-heading">
              <p className="eyebrow">ТВОИ НАХОДКИ</p>
              <h1 id="collection-title">Моя <em>коллекция</em></h1>
              <p>Каждый предмет хранится отдельно. Продажа одной копии не затронет остальные.</p>
            </div>
            <div className="collection-balance-strip"><span>ДЕМО-БАЛАНС</span><b>{loaded ? formattedBalance : '—'} <i>✦</i></b></div>
            <div className="collection-toolbar">
              <div className="collection-filters" role="tablist" aria-label="Фильтр предметов по редкости">
                {collectionFilters.map((filter) => (
                  <button key={filter.id} type="button" role="tab" aria-selected={collectionFilter === filter.id} className={collectionFilter === filter.id ? 'is-selected' : ''} onClick={() => setCollectionFilter(filter.id)}>{filter.label}</button>
                ))}
              </div>
              <span className="collection-result-count">{filteredCollection.length} {filteredCollection.length === 1 ? 'предмет' : 'предметов'}</span>
            </div>
            {filteredCollection.length > 0 ? (
              <div className="collectible-grid">
                {filteredCollection.map((entry) => {
                  const item = collectibleItems[entry.itemId]
                  if (!item) return null
                  return (
                    <article className={`collectible-card rarity-frame-${item.rarity}`} key={entry.id}>
                      <div className={`collectible-art rarity-back-${item.rarity}`}><ItemIllustration itemId={entry.itemId} size={96} /><span className="collectible-spark" aria-hidden="true">✦</span></div>
                      <div className="collectible-copy">
                        <span className={`rarity-pill rarity-${item.rarity}`}>{item.rarityLabel}</span>
                        <h2>{item.name}</h2>
                        <p>{item.description}</p>
                        <div className="collectible-sale-price"><span>ЦЕНА ПРОДАЖИ</span><b>{item.sellPrice} <i>✦</i></b></div>
                        <button className="sell-button" type="button" onClick={() => requestSale(entry)} aria-label={`Продать ${item.name} за ${item.sellPrice} демо-очков`}>Продать за {item.sellPrice} <span aria-hidden="true">✦</span></button>
                      </div>
                    </article>
                  )
                })}
              </div>
            ) : collection.length === 0 ? (
              <div className="collection-empty-state"><div className="empty-star">✧</div><h2>Коллекция ждёт первую звезду</h2><p>Открой сундук — найденный предмет появится здесь и сохранится на этом устройстве.</p><button className="gold-button" type="button" onClick={() => selectTab('chests')}>К тайным сундукам</button></div>
            ) : (
              <div className="collection-empty-state filtered-empty"><div className="empty-star">✧</div><h2>Пока нет предметов этой редкости</h2><p>Попробуй другой фильтр или открой новый сундук.</p></div>
            )}
            <p className="collection-local-note">Предметы и баланс сохраняются в этом браузере. Демо-очки нельзя купить или вывести.</p>
            <div className="collection-status" role="status" aria-live="polite">{notice}</div>
          </section>
        )}

        {tab === 'vip' && (
          <section className="vip-page" aria-labelledby="vip-page-title">
            <header className="vip-page-heading"><p className="eyebrow">ПРОГРЕСС ТОЛЬКО ЗА ИГРУ</p><h1 id="vip-page-title">Зал <em>VIP</em></h1><p>Набирай опыт в колесе и сундуках. VIP-статус растёт только за XP — не за деньги.</p></header>

            <section className={`vip-showcase vip-theme-${vipStatus.current.id}`} aria-label={`Текущий уровень VIP ${vipStatus.current.title}`}>
              <div className="vip-showcase-top"><span className="vip-emblem" aria-hidden="true">{vipStatus.current.icon}</span><div><span className="vip-overline">ТВОЙ ТЕКУЩИЙ УРОВЕНЬ</span><h2>{vipStatus.current.title}</h2></div><b className="vip-xp-total">{player.experience}<small> XP</small></b></div>
              <div className="vip-ladder" aria-label="Шкала VIP-уровней">
                {vipTiers.map((tier) => <div key={tier.id} className={`vip-ladder-step ${player.experience >= tier.minXp ? 'is-reached' : ''} ${vipStatus.current.id === tier.id ? 'is-current' : ''}`}><span>{tier.icon}</span><small>{tier.title}</small></div>)}
              </div>
              {vipStatus.next ? <><div className="vip-large-progress" role="progressbar" aria-label={`Прогресс до ${vipStatus.next.title}`} aria-valuemin={vipStatus.current.minXp} aria-valuemax={vipStatus.next.minXp} aria-valuenow={player.experience}><span style={{ width: `${vipStatus.progress}%` }} /></div><p className="vip-next-copy">Ещё <b>{vipStatus.remaining} XP</b> до <b>{vipStatus.next.title}</b></p></> : <p className="vip-next-copy vip-max-copy">Ты достиг максимального VIP-уровня.</p>}
              <p className="vip-earned-note">Опыт начисляется за игровые действия и задания. Баланс и предметы от VIP не меняются.</p>
            </section>

            <section className="vip-tiers-section" aria-labelledby="vip-tiers-title">
              <div className="vip-section-heading"><div><p className="eyebrow">ЧЕТЫРЕ СТУПЕНИ</p><h2 id="vip-tiers-title">Уровни и привилегии</h2></div></div>
              <div className="vip-tier-cards">
                {vipTiers.map((tier) => {
                  const isCurrent = vipStatus.current.id === tier.id
                  const isReached = player.experience >= tier.minXp
                  return (
                    <article key={tier.id} className={`vip-tier-card vip-tier-card-${tier.id} ${isCurrent ? 'is-current' : ''}`}>
                      <div className="vip-tier-card-top"><span className="vip-tier-icon">{tier.icon}</span><div><h3>{tier.title}</h3><small>{tier.minXp === 0 ? 'Стартовый уровень' : `${tier.minXp} XP`}</small></div><span className={`vip-tier-state ${isCurrent ? 'state-current' : isReached ? 'state-open' : 'state-locked'}`}>{isCurrent ? 'Текущий' : isReached ? 'Открыт' : 'Закрыт'}</span></div>
                      <ul>{tier.benefits.map((benefit) => <li key={benefit}><span aria-hidden="true">✦</span>{benefit}</li>)}</ul>
                    </article>
                  )
                })}
              </div>
            </section>

            <section className="vip-tasks-section" aria-labelledby="vip-tasks-title">
              <div className="vip-section-heading"><div><p className="eyebrow">ЕЖЕДНЕВНЫЙ XP</p><h2 id="vip-tasks-title">Задания дня</h2></div><span className="vip-day-tag">обновятся завтра</span></div>
              <div className="vip-task-list">
                {vipDailyTasks.map((task) => {
                  const progress = dailyTaskState.progress[task.id] || 0
                  const claimed = dailyTaskState.claimed.includes(task.id)
                  const complete = progress >= task.target
                  return (
                    <article className={`vip-task-card ${complete ? 'is-complete' : ''} ${claimed ? 'is-claimed' : ''}`} key={task.id}>
                      <div className="vip-task-icon" aria-hidden="true">{task.id === 'wheel' ? '◉' : task.id === 'chest' ? '♧' : '✧'}</div>
                      <div className="vip-task-content"><div className="vip-task-title-row"><h3>{task.title}</h3><span>{progress}/{task.target}</span></div><p>{task.description}</p><div className="vip-task-track"><span style={{ width: `${Math.min(100, progress / task.target * 100)}%` }} /></div><span className="vip-task-reward">Награда: +{task.rewardXp} XP</span></div>
                      <button className={`vip-task-button ${complete && !claimed ? 'can-claim' : ''}`} type="button" disabled={claimed} onClick={() => complete ? claimVipTask(task.id) : selectTab(task.destination)}>{claimed ? 'Получено' : complete ? 'Забрать XP' : 'К заданию'}</button>
                    </article>
                  )
                })}
              </div>
              <p className="vip-task-footnote">Задания обновляются раз в день по местному времени. Награду нужно забрать вручную.</p>
            </section>

            <section className="vip-xp-history" aria-labelledby="vip-xp-history-title">
              <div className="vip-section-heading"><div><p className="eyebrow">ПУТЬ К СЛЕДУЮЩЕМУ УРОВНЮ</p><h2 id="vip-xp-history-title">История XP</h2></div><span className="vip-day-tag">последние 10</span></div>
              {xpHistory.length > 0 ? <ol className="vip-xp-list">{xpHistory.map((entry) => <li key={entry.id}><span className={`vip-xp-kind kind-${entry.type}`} aria-hidden="true">{entry.type === 'task' ? '✓' : entry.type === 'chest' ? '♧' : entry.type === 'sale' ? '↗' : '◉'}</span><div><strong>{entry.title}</strong><small>{entry.detail}</small></div><b>+{entry.xp} XP</b><time>{entry.createdAt ? formatHistoryDate(entry.createdAt) : 'Ранее'}</time></li>)}</ol> : <div className="vip-empty-history"><span aria-hidden="true">✧</span><p>Выполни игровое действие или задание — начисленный XP появится здесь.</p></div>}
              <p className="vip-history-note">Сохраняются последние записи о получении XP. Старые данные игрока не обнуляются.</p>
            </section>
            <p className="vip-disclaimer">VIP-уровни и задания используют только виртуальный опыт. Здесь нет денежных ставок, покупок или выплат.</p>
            <div className="vip-message" role="status" aria-live="polite">{vipMessage}</div>
          </section>
        )}

        {tab === 'profile' && (
          <section className="profile-view" aria-labelledby="profile-title">
            <div className="profile-heading"><p className="eyebrow">ТВОЯ ЗВЁЗДНАЯ ИСТОРИЯ</p><h1 id="profile-title">Мой <em>профиль</em></h1></div>
            <div className="profile-identity-card">
              <div className={`profile-avatar avatar-${selectedAvatar.color} vip-frame-${vipStatus.current.id}`} aria-label={`Аватар: ${selectedAvatar.label}; VIP ${vipStatus.current.title}`}><span aria-hidden="true">{selectedAvatar.symbol}</span><i aria-hidden="true" /></div>
              <div className="profile-identity-copy">
                <span className={`profile-rank vip-rank-${vipStatus.current.id}`}><span aria-hidden="true">{vipStatus.current.icon}</span> VIP {vipStatus.current.title}</span>
                <small className="player-level-label">УРОВЕНЬ ИГРОКА {playerLevel}</small>
                {!editingName ? (
                  <><h2>{player.name}</h2><button className="text-action" type="button" onClick={() => { setNameDraft(player.name); setEditingName(true); setProfileMessage('') }}>Изменить имя <span aria-hidden="true">↗</span></button></>
                ) : (
                  <form className="name-edit-form" onSubmit={savePlayerName}>
                    <label htmlFor="player-name">Имя игрока</label>
                    <input id="player-name" type="text" autoComplete="nickname" maxLength={24} value={nameDraft} onChange={(event) => setNameDraft(event.target.value)} />
                    <div className="name-edit-actions"><button className="gold-button" type="submit">Сохранить</button><button className="quiet-button" type="button" onClick={() => { setEditingName(false); setNameDraft(player.name) }}>Отмена</button></div>
                  </form>
                )}
              </div>
            </div>

            <div className="level-card">
              <div className="level-card-top"><span>УРОВЕНЬ {playerLevel}</span><b>{levelProgress}<small> / 100 XP</small></b></div>
              <div className="level-track" role="progressbar" aria-label="Прогресс до следующего уровня" aria-valuemin={0} aria-valuemax={100} aria-valuenow={levelProgress}><span style={{ width: `${levelProgress}%` }} /></div>
              <p>{100 - levelProgress} XP до следующего уровня · опыт начисляется за игру и находки.</p>
            </div>

            <section className={`vip-progress-card vip-theme-${vipStatus.current.id}`} aria-labelledby="vip-progress-title">
              <div className="vip-progress-top">
                <span className="vip-emblem" aria-hidden="true">{vipStatus.current.icon}</span>
                <div><p className="eyebrow">ЗВЁЗДНЫЙ СТАТУС</p><h2 id="vip-progress-title">VIP {vipStatus.current.title}</h2></div>
                <b className="vip-xp-total">{player.experience} <small>XP</small></b>
              </div>
              <div className="vip-tier-rail" aria-label="Уровни VIP">
                {vipTiers.map((tier) => <span key={tier.id} className={`vip-tier-dot vip-dot-${tier.id} ${player.experience >= tier.minXp ? 'is-reached' : ''}`} title={`${tier.title}: ${tier.minXp} XP`}>{tier.icon}</span>)}
              </div>
              {vipStatus.next ? <>
                <div className="vip-progress-track" role="progressbar" aria-label={`Прогресс до VIP ${vipStatus.next.title}`} aria-valuemin={vipStatus.current.minXp} aria-valuemax={vipStatus.next.minXp} aria-valuenow={player.experience}><span style={{ width: `${vipStatus.progress}%` }} /></div>
                <p className="vip-progress-copy">Ещё <strong>{vipStatus.remaining} XP</strong> до уровня <strong>{vipStatus.next.title}</strong></p>
              </> : <p className="vip-progress-copy vip-max-copy">Алмазный статус достигнут. Ты на вершине SECRET STARS.</p>}
              <p className="vip-xp-rule">XP дают вращения колеса, открытие сундуков и задания. Опыт не связан с деньгами.</p>
              <button className="vip-open-link" type="button" onClick={() => selectTab('vip')}>Открыть VIP-зал <span aria-hidden="true">↗</span></button>
            </section>

            <div className="profile-stats-grid">
              <div className="profile-stat stat-balance"><span>ДЕМО-БАЛАНС</span><b>{loaded ? formattedBalance : '—'} <i>✦</i></b></div>
              <div className="profile-stat"><span>ПРЕДМЕТЫ</span><b>{collection.length}</b></div>
              <div className="profile-stat"><span>СУНДУКИ ОТКРЫТЫ</span><b>{player.chestsOpened}</b></div>
              <div className="profile-stat"><span>ВРАЩЕНИЯ КОЛЕСА</span><b>{player.wheelSpins}</b></div>
              <div className="profile-stat profile-stat-wide"><span>ДЕМО-ОЧКОВ ПОЛУЧЕНО</span><b>{new Intl.NumberFormat('ru-RU').format(player.pointsEarned)} <i>✦</i></b></div>
            </div>

            <section className="avatar-choice-section" aria-labelledby="avatar-choice-title">
              <div className="profile-section-heading"><div><p className="eyebrow">ТВОЙ СИМВОЛ</p><h2 id="avatar-choice-title">Выбери аватар</h2></div><span className="avatar-selection-name">{selectedAvatar.label}</span></div>
              <div className="avatar-choice-grid">
                {avatarChoices.map((avatar) => (
                  <button key={avatar.id} type="button" className={`avatar-choice ${player.avatarId === avatar.id ? 'is-selected' : ''}`} aria-pressed={player.avatarId === avatar.id} aria-label={`Выбрать аватар: ${avatar.label}`} onClick={() => chooseAvatar(avatar.id)}>
                    <span className={`avatar-choice-orb avatar-${avatar.color}`} aria-hidden="true">{avatar.symbol}</span><span>{avatar.label}</span>
                  </button>
                ))}
              </div>
            </section>

            <section className="activity-section" aria-labelledby="activity-title">
              <div className="profile-section-heading"><div><p className="eyebrow">ПОСЛЕДНИЕ СОБЫТИЯ</p><h2 id="activity-title">История действий</h2></div><span className="activity-limit">до 30 записей</span></div>
              {player.history.length > 0 ? (
                <ol className="activity-list">
                  {player.history.slice(0, 8).map((activity) => (
                    <li className="activity-row" key={activity.id}>
                      <span className={`activity-icon activity-${activity.type}`} aria-hidden="true">{activity.type === 'chest' ? '♧' : activity.type === 'sale' ? '↗' : '◉'}</span>
                      <div className="activity-copy"><strong>{activity.title}</strong><span>{activity.detail}</span>{activity.xp > 0 && <b className="activity-xp">+{activity.xp} XP</b>}</div>
                      <time dateTime={activity.createdAt || undefined}>{activity.createdAt ? formatHistoryDate(activity.createdAt) : 'Ранее'}</time>
                    </li>
                  ))}
                </ol>
              ) : <div className="activity-empty"><span aria-hidden="true">✧</span><p>История начнётся после следующего вращения или открытия сундука.</p></div>}
              <p className="profile-history-note">Старые очки и предметы сохранены. Счётчик сундуков восстановлен по сохранённым находкам; прежняя подробная история не велась. Новые действия записываются с этого обновления.</p>
            </section>

            <div className="profile-footer-actions"><span className="profile-saved-note">Профиль хранится в этом браузере.</span><button className="profile-reset-link" type="button" onClick={() => setModal('reset')}>Сбросить демо-прогресс</button></div>
            <div className="profile-message" role="status" aria-live="polite">{profileMessage}</div>
          </section>
        )}

        <nav className="bottom-nav" aria-label="Основная навигация">
          {navItems.map((item) => (
            <button key={item.id} type="button" disabled={spinning || Boolean(openingChest)} className={`nav-item ${tab === item.id ? 'is-active' : ''}`} onClick={() => selectTab(item.id)} aria-current={tab === item.id ? 'page' : undefined}>
              <span className="nav-symbol" aria-hidden="true">{item.symbol}</span><span>{item.label}</span>
            </button>
          ))}
        </nav>
      </div>

      {pendingReward && activeChest && reelWinner && (
        <div className={`opening-overlay ${openingPhase === 'won' ? `is-won rarity-${reelWinner.rarity}` : ''}`} role="dialog" aria-modal="true" aria-labelledby="opening-title" aria-busy={openingPhase === 'rolling'}>
          <div className="opening-aurora opening-aurora-one" aria-hidden="true" />
          <div className="opening-aurora opening-aurora-two" aria-hidden="true" />
          <header className="opening-header">
            <div className="opening-brand"><span className="opening-brand-mark"><StarMark size={18} /></span><span>SECRET <b>STARS</b><small>ЗИМНЯЯ КОЛЛЕКЦИЯ</small></span></div>
            <button className="sound-toggle" type="button" aria-pressed={soundEnabled} onClick={() => setSoundEnabled((value) => !value)}><span aria-hidden="true">{soundEnabled ? '♫' : '♪̸'}</span><span>Звук {soundEnabled ? 'вкл.' : 'выкл.'}</span></button>
          </header>
          <main className="opening-main">
            <p className="eyebrow">{openingPhase === 'won' ? 'СОКРОВИЩЕ НАЙДЕНО' : 'ТАЙНЫЙ СУНДУК'}</p>
            <h2 id="opening-title">{activeChest.name} <em>сундук</em></h2>
            <p className="opening-caption">{openingPhase === 'won' ? 'Лента остановилась на твоей награде.' : 'Звёзды уже выбрали предмет. Смотри, где остановится лента.'}</p>

            <div className={`reel-frame ${openingPhase === 'won' ? `reel-frame-won rarity-${reelWinner.rarity}` : ''}`}>
              <div className="reel-viewport" ref={reelViewportRef}>
                <div className="reel-track" ref={reelTrackRef} style={{ transform: `translate3d(${reelOffset}px, 0, 0)`, transition: reelAnimating ? `transform ${REEL_DURATION_MS}ms cubic-bezier(.08,.72,.14,1)` : 'none' }}>
                  {reelItems.map((entry) => {
                    const item = collectibleItems[entry.itemId]
                    if (!item) return null
                    return (
                      <article key={entry.key} data-reel-winner={entry.isWinner ? 'true' : undefined} className={`reel-card rarity-${item.rarity} ${entry.isWinner && openingPhase === 'won' ? 'is-winner' : ''}`}>
                        <div className="reel-card-art"><ItemIllustration itemId={entry.itemId} size={82} /></div>
                        <span className={`reel-rarity rarity-${item.rarity}`}>{item.rarityLabel}</span>
                        <strong>{item.name}</strong>
                      </article>
                    )
                  })}
                </div>
                <div className="reel-pointer" aria-hidden="true"><i /></div>
                <div className="reel-edge reel-edge-left" aria-hidden="true" />
                <div className="reel-edge reel-edge-right" aria-hidden="true" />
              </div>
            </div>
            <div className="opening-status" aria-live="polite">{openingPhase === 'won' ? 'Предмет выбран заранее по шансам сундука' : 'Открываем…'}</div>

            {openingPhase === 'won' && (
              <section className={`opening-prize-summary rarity-summary-${reelWinner.rarity}`} aria-live="polite">
                <div className="prize-particle-ring" aria-hidden="true">
                  {Array.from({ length: 18 }, (_, index) => {
                    const angle = (index / 18) * Math.PI * 2
                    return <i key={index} style={{ '--particle-x': `${Math.cos(angle) * 82}px`, '--particle-y': `${Math.sin(angle) * 82}px`, '--particle-delay': `${(index % 6) * 0.08}s` }} />
                  })}
                </div>
                <div className={`opening-prize-art rarity-${reelWinner.rarity}`}><ItemIllustration itemId={pendingReward.itemId} size={104} /></div>
                <span className={`rarity-pill rarity-${reelWinner.rarity}`}>{reelWinner.rarityLabel}</span>
                <h3>{reelWinner.name}</h3>
                <p>{reelWinner.description}</p>
                <div className="opening-prize-value"><span>ЦЕНА ПРОДАЖИ В КОЛЛЕКЦИИ</span><b>{reelWinner.sellPrice} <i>✦</i></b></div>
                <button className="gold-button claim-prize-button" type="button" onClick={claimChestReward}>Забрать предмет <span aria-hidden="true">✦</span></button>
                <p className="opening-footnote">Предмет попадёт в коллекцию после нажатия. Только демо-очки, без денежных выплат.</p>
              </section>
            )}
          </main>
          <footer className="opening-footer">Шансы выпадения показаны на карточке сундука</footer>
        </div>
      )}

      {vipUpgrade && vipUpgradeFrom && vipUpgradeTo && (
        <div className={`vip-levelup-overlay vip-levelup-${vipUpgradeTo.id}`} role="dialog" aria-modal="true" aria-labelledby="vip-levelup-title">
          <div className="levelup-stars" aria-hidden="true">{Array.from({ length: 22 }, (_, index) => { const angle = (index / 22) * Math.PI * 2; return <i key={index} style={{ '--dx': `${Math.cos(angle) * (74 + (index % 4) * 23)}px`, '--dy': `${Math.sin(angle) * (74 + (index % 4) * 23)}px`, '--delay': `${(index % 7) * 0.06}s` }} /> })}</div>
          <div className="levelup-card">
            <p className="eyebrow">ПОВЫШЕНИЕ VIP-УРОВНЯ</p>
            <div className={`levelup-emblem levelup-emblem-${vipUpgradeTo.id}`}><span>{vipUpgradeTo.icon}</span><i aria-hidden="true">✦</i></div>
            <div className="levelup-transition"><span>{vipUpgradeFrom.title}</span><b aria-hidden="true">→</b><span>{vipUpgradeTo.title}</span></div>
            <h2 id="vip-levelup-title">Новый статус<br /><em>{vipUpgradeTo.title}</em></h2>
            <p className="levelup-copy">Ты достиг {vipUpgradeTo.minXp} XP благодаря игре. Новый VIP-статус уже отмечен в профиле.</p>
            <ul className="levelup-benefits">{vipUpgradeTo.benefits.map((benefit) => <li key={benefit}><span aria-hidden="true">✦</span>{benefit}</li>)}</ul>
            <button className="gold-button levelup-continue" type="button" onClick={() => setVipUpgrade(null)}>Продолжить</button>
            <small className="levelup-footnote">Уровень получен за виртуальный XP — без покупок и денежных ставок.</small>
          </div>
        </div>
      )}

      {modal && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) closeModal() }}>
        <section className="dialog-card" role="dialog" aria-modal="true" aria-labelledby="dialog-title">
          <button className="dialog-close" type="button" onClick={closeModal} aria-label="Закрыть">×</button>
          {modal === 'chest-prize' && prizeItem ? <div className="dialog-item-art"><ItemIllustration itemId={chestPrize.itemId} size={112} /></div> : modal === 'sale-confirm' && pendingSaleItem ? <div className="dialog-item-art sale-item-art"><ItemIllustration itemId={pendingSale.itemId} size={102} /></div> : <span className="dialog-star"><StarMark size={24} /></span>}
          <p className="eyebrow">SECRET STARS</p>
          <h2 id="dialog-title">{modal === 'reset' ? 'Сбросить прогресс?' : modal === 'profile' ? 'Твой профиль' : modal === 'chest-prize' ? 'Находка открыта' : modal === 'sale-confirm' ? 'Подтвердить продажу?' : 'Только демо-очки'}</h2>
          {modal === 'chest-prize' && prizeItem ? <div className="dialog-prize"><span className={`rarity-pill rarity-${prizeItem.rarity}`}>{prizeItem.rarityLabel}</span><h3>{prizeItem.name}</h3><p>{prizeItem.description}</p><small>из сундука «{chestPrize.chestName}» · {chestPrize.saved ? 'сохранено на устройстве' : 'не сохранено браузером'}</small></div> : modal === 'sale-confirm' && pendingSaleItem ? <div className="sale-confirm-copy"><span className={`rarity-pill rarity-${pendingSaleItem.rarity}`}>{pendingSaleItem.rarityLabel}</span><p>Продать «{pendingSaleItem.name}»? Предмет исчезнет из коллекции, а демо-очки поступят на баланс.</p><div className="sale-confirm-total"><span>НА БАЛАНС</span><b>+{pendingSaleItem.sellPrice} <i>✦</i></b></div></div> : <p>{modal === 'reset' ? 'Баланс, коллекция и результат сегодняшнего вращения будут удалены с этого устройства.' : modal === 'profile' ? 'Имя, аватар и статистика хранятся в этом браузере. Старые очки и предметы сохранены.' : 'Баллы не имеют денежной ценности, не покупаются и не выводятся. Это бесплатная игра для развлечения.'}</p>}
          {modal === 'profile' && <p className="dialog-balance">Баланс: <strong>{formattedBalance} ✦</strong></p>}
          {modal === 'reset' ? <div className="dialog-actions"><button className="quiet-button" type="button" onClick={closeModal}>Оставить</button><button className="gold-button" type="button" onClick={resetProgress}>Сбросить</button></div> : modal === 'chest-prize' ? <button className="gold-button dialog-ok" type="button" onClick={() => { setModal(''); selectTab('collection') }}>В коллекцию</button> : modal === 'sale-confirm' ? <div className="dialog-actions"><button className="quiet-button" type="button" onClick={closeModal}>Отмена</button><button className="gold-button" type="button" disabled={!pendingSaleItem || saleLock.current} onClick={confirmSale}>Продать предмет</button></div> : <button className="gold-button dialog-ok" type="button" onClick={() => setModal(modal === 'profile' ? 'reset' : '')}>{modal === 'profile' ? 'Сбросить демо-прогресс' : 'Понятно'}</button>}
        </section>
      </div>}
    </main>
  )
}
