import baileys from "@whiskeysockets/baileys"
import pino from "pino"
import qrcode from "qrcode-terminal"

const { default: makeWASocket, useMultiFileAuthState } = baileys

// ===== SETTINGS =====
function defaultSettings() {
  return {
    autoRead: false,
    autoTyping: false,
    autoReply: false,
    autoReact: false,
    antiDelete: false,
    antiViewOnce: false,
    antiCall: false,
    antiLink: false,
    antiSpam: false,
    welcome: false,
    bye: false,
    autoAdmin: false,
    fakeTyping: false,
    fakeRecording: false,
    alwaysOnline: false,
    alwaysOffline: false,
    readCmd: false,
    gameMode: false,
    xpSystem: false,
    downloadMode: false
  }
}

let db = {}

async function startBot() {

const { state, saveCreds } = await useMultiFileAuthState("auth")

const sock = makeWASocket({
  auth: state,
  logger: pino({ level: "silent" })
})

sock.ev.on("creds.update", saveCreds)

// ===== CONNECT =====
sock.ev.on("connection.update", ({ connection, qr }) => {

  if (qr) {
    console.log("📱 Scan QR:")
    qrcode.generate(qr, { small: true })
  }

  if (connection === "open") {
    console.log("✅ *_SITHU-MD CONNECTED_* 🔥")
  }

})

// ===== MESSAGES =====
sock.ev.on("messages.upsert", async ({ messages, type }) => {

  if (type !== "notify") return

  const m = messages[0]
  if (!m.message) return

  const raw =
    m.message.conversation ||
    m.message.extendedTextMessage?.text ||
    ""

  const text = raw.trim().toLowerCase()
  const jid = m.key.remoteJid

  console.log("MSG:", text)

  // init user
  if (!db[jid]) db[jid] = defaultSettings()
  const user = db[jid]

  // ===== AUTO FEATURES =====
  if (user.autoRead) await sock.readMessages([m.key])

  if (user.autoTyping)
    await sock.sendPresenceUpdate("composing", jid)

  if (user.autoReply && !text.startsWith(".")) {
    await sock.sendMessage(jid, {
      text: "🤖 *_Auto Reply ON_*"
    })
  }

  // ===== MENU =====
  if (text.startsWith(".menu")) {

    let msg = `🔥 *_SITHU-MD BOT_* 🔥

╭━━━〔 *MAIN MENU* 〕━━━⬣
┃ 📥 *_Download System_*
┃ 🎮 *_Game System_*
┃ ⚙️ *_Settings Panel_*
┃ 🛡️ *_Security System_*
╰━━━━━━━━━━━━━━━⬣

💡 Type: *.settings*

> *_Powered by SITHU-MD_* 🚀`

    await sock.sendMessage(jid, { text: msg })
  }

  // ===== SETTINGS =====
  if (text.startsWith(".settings")) {

    let msg = `⚙️ *_SETTINGS PANEL_* ⚙️\n\n`

    Object.keys(user).forEach((k, i) => {
      msg += `${i+1}. *_${k}_* : ${user[k] ? "🟢 ON" : "🔴 OFF"}\n`
    })

    msg += `\n✏️ Reply: *_number on_* / *_number off_*`

    await sock.sendMessage(jid, { text: msg })
  }

  // ===== TOGGLE =====
  if (/^\d+\s(on|off)$/i.test(text)) {

    let [num, val] = text.split(" ")
    val = val === "on"

    let keys = Object.keys(user)

    if (keys[num-1]) {
      user[keys[num-1]] = val

      await sock.sendMessage(jid, {
        text: `✅ *_${keys[num-1]}_* → ${val ? "🟢 ON" : "🔴 OFF"}`
      })
    }
  }

})

}

startBot()