if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js')

const installButton = document.getElementById('install')
const iosHint = document.getElementById('ios-install')
const installed = () =>
  window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true
const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent)

let installPrompt = null

window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault()
  installPrompt = event
  installButton.hidden = false
})

installButton.addEventListener('click', async () => {
  if (!installPrompt) return
  installPrompt.prompt()
  await installPrompt.userChoice
  installPrompt = null
  installButton.hidden = true
})

window.addEventListener('appinstalled', () => {
  installButton.hidden = true
})

if (isIos && !installed()) iosHint.hidden = false
