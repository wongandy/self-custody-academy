// Source dictionary. Every other locale must match this shape exactly
// (same keys, same number of lines in every list) — see `Dictionary` below.
//
// Text shown on the simulated device screens (hardware wallet, exchange phone,
// Cairn wallet window) is intentionally NOT translated and lives in those
// components. When a mentor line names a button on one of those screens, keep
// the button's English label in the translation so it matches what's on screen.
//
// `{name}` placeholders are filled with `fmt()`. `{icon}` marks where an inline
// icon is drawn inside a mentor line.

const en = {
  common: {
    nudge: "No need to do that now. Let's stick to the plan.",
    nudgeLater: "We'll get to that later! For now, let's stick to the current step.",
    /** Spoken label for the inline ✓ chip on lines that show the icon without naming the button. */
    checkmarkButton: 'checkmark button',
    wrongAnswer: 'Not quite. Take another look at the choices and try again.',
    continue: 'Continue',
    completeLesson: 'Complete lesson',
    finishLesson: 'Finish lesson',
    mentorAria: '{name}, your mentor',
    academyMentorAria: 'Andy, your academy mentor',
    captionPhone: 'Phone',
    captionWalletSoftware: 'Wallet software',
    captionHardwareWallet: 'Hardware wallet',
  },
  quiz: {
    checkIn: 'Lesson check-in',
    groupAria: 'Quick knowledge check',
    progress: 'Question {current} of {total}',
    next: 'Next question',
    finish: 'Finish lesson',
  },
  header: {
    homeAria: 'Self Custody Academy home',
    backHome: 'Back to home',
    backRoadmap: 'Back to roadmap',
    leaveLesson: {
      title: 'Leave this lesson?',
      body: "You'll go back to the roadmap, and this lesson will start from the beginning next time.",
      stay: 'Stay',
      leave: 'Leave lesson',
    },
    replayLesson: 'Replay lesson',
    replayLessonConfirm: {
      title: 'Replay this lesson?',
      body: "You'll start again from the beginning. Where you are now won't be kept.",
      stay: 'Keep going',
      leave: 'Replay lesson',
    },
    toLight: 'Switch to light mode',
    toDark: 'Switch to dark mode',
    signOut: 'Sign out',
    account: 'Account',
    signedInAs: 'Signed in as',
    myRoadmap: 'My roadmap',
    continueLesson: 'Continue Lesson {n}',
    language: 'Language',
  },
  // 404 page (dist/404.html). Static: shown by Netlify for unknown URLs, no app.
  notFound: {
    pageTitle: 'Page not found',
    title: '404',
    eyebrow: 'Page not found',
    lead: "That page doesn't exist. It may have moved, or the link may have a typo.",
    home: 'Go to home page',
    lessons: 'See all lessons',
  },
  // Only for the browser tab, search results and link previews; never shown on the page.
  // Written around what people search for. Keep titles under ~37 characters: the tab adds
  // " · Self-Custody Academy", and Google cuts titles at about 60.
  seo: {
    getStarted: {
      title: 'Start Learning Bitcoin Self-Custody',
      description: "Meet Andy, your guide to Bitcoin self-custody, and practice with a simulated hardware wallet and wallet app. Everything is simulated, so there's zero risk.",
    },
    chooseYourJourney: {
      title: 'Bitcoin Self-Custody Learning Paths',
      description: "Choose your path: start with essential self-custody skills, like setting up a hardware wallet and backing up your seed phrase, then go further when ready.",
    },
    roadmap: {
      title: 'Bitcoin Self-Custody Course: 7 Lessons',
      description: 'Seven free, hands-on Bitcoin self-custody lessons: set up a hardware wallet, store your seed phrase, receive, send and withdraw bitcoin, and recover a wallet.',
    },
    lessons: [
      {
        title: 'How to Set Up a Hardware Wallet',
        description: 'Learn how to set up a Bitcoin hardware wallet step by step: initialize the device and write down your recovery phrase. A free, risk-free simulation.',
      },
      {
        title: 'How to Store Your Seed Phrase Safely',
        description: 'How to store your Bitcoin seed phrase (recovery phrase) safely: keep your 12 words on paper, safe from fire, flood and prying eyes. A free interactive lesson.',
      },
      {
        title: 'Connect a Hardware Wallet to an App',
        description: 'Learn how to connect your hardware wallet to wallet software to see your Bitcoin balance, history and payments. Practice in a free, risk-free simulation.',
      },
      {
        title: 'How to Receive Bitcoin Safely',
        description: 'Learn how to receive bitcoin to your hardware wallet: create a receive address, check it on the device and get your first payment. A free, risk-free simulation.',
      },
      {
        title: 'How to Recover a Hardware Wallet',
        description: 'Lost, stolen or broken hardware wallet? Learn how to restore your Bitcoin wallet from your recovery phrase on a new device. Practice in a risk-free simulation.',
      },
      {
        title: 'Withdraw Bitcoin from an Exchange',
        description: 'Not your keys, not your coins. Learn how to withdraw bitcoin from an exchange to your own hardware wallet, step by step, in a free, risk-free simulation.',
      },
      {
        title: 'Send Bitcoin from a Hardware Wallet',
        description: 'Learn to send bitcoin from your hardware wallet: prepare the transaction in your wallet app, check the details and sign it on the device. Risk-free simulation.',
      },
    ],
  },
  home: {
    illustrationAria: 'Bitcoin self-custody illustration',
    titleBefore: 'The most fun way to master ',
    titleEm: 'self-custody',
    titleAfter: ' and secure your Bitcoin.',
    getStarted: 'Get started',
    haveAccount: 'Sign in',
    footerMode: 'Simulation only',
    footerNoBtc: 'No real BTC',
    footerSupportedBy: 'Supported by',
    footerAbout: 'About',
    footerContact: 'Contact',
    footerDonate: 'Tip jar',
    footerNavAria: 'Site links',
  },
  about: {
    eyebrow: "About",
    titleBefore: "Hi, I'm ",
    titleEm: "Andy",
    titleAfter: "",
    intro: [
      "I'm a Bitcoiner who's a little obsessed with self-custody.",
      "Most people learn it from videos and articles but never try it hands-on. Setting up a wallet feels daunting, and one mistake feels costly.",
      "So I built this site to let you practice self-custody risk-free, until you're ready to do it for real.",
    ],
    quote: "Bitcoin is freedom. Holding your own keys is how you keep it.",
    doingTitle: "What I'm up to",
    doing: [
      { title: "Teaching", body: "I run regular self-custody workshops at Code Orange. Join us on Discord." },
      { title: "Speaking", body: "I've spoken on a self-custody panel at Bitmela and presented this site at Bitcoin Thailand Conference." },
      { title: "Meetups", body: "I host Bitcoin meetups in Cebu City. Come say hi!" },
      { title: "Learning", body: "I completed My First Bitcoin's Educator Training Program and AmityAge's Bitcoin Educators Academy." },
    ],
    eventsTitle: 'Out in the wild',
    eventsIntro: 'A few moments from teaching, talking and learning Bitcoin across Asia.',
    events: [
      {
        caption: "Covering self-custody at AmityAge's Bitcoin Individual Treasury workshop",
        place: 'Jakarta, Indonesia · Jul 2026',
        alt: "Andy presenting on self-custody to a room at AmityAge's Bitcoin Individual Treasury workshop in Jakarta",
      },
      {
        caption: "Graduating from My First Bitcoin's Educator Training Program",
        place: 'Surabaya, Indonesia · Aug 2026',
        alt: 'Andy on stage holding a graduation certificate at the Bitcoin Indonesia x My First Bitcoin Unconference in Surabaya',
      },
      {
        caption: 'Self-custody panel on the Bitshala stage at Bitmela: the risks, the rewards, the best tools',
        place: 'Jaipur, India · Oct 2026',
        alt: 'Andy on stage with three other panelists at Bitmela in Jaipur',
      },
      {
        caption: 'Mic in hand, making the case for holding your own keys',
        place: 'Jaipur, India · Oct 2026',
        alt: 'Andy speaking into a microphone during the Bitmela self-custody panel',
      },
      {
        caption: 'Presenting this site at Bitcoin Thailand Conference',
        place: 'Bangkok, Thailand · Nov 2026',
        alt: 'Andy on stage beside the Self Custody Academy title slide at Bitcoin Thailand Conference in Bangkok',
      },
      {
        caption: 'Walking the room through the lessons, live',
        place: 'Bangkok, Thailand · Nov 2026',
        alt: 'Andy at a laptop on stage with the Self Custody Academy roadmap projected behind him',
      },
      {
        caption: "Learning how to teach Bitcoin at AmityAge's Bitcoin Educators Academy",
        place: 'Chiang Mai, Thailand · Nov 2026',
        alt: "Andy and the Bitcoin Educators Academy class holding up their certificates in Chiang Mai",
      },
    ],
    eventsEnlarge: 'View larger',
    eventsClose: 'Close',
    eventsPrev: 'Previous photo',
    eventsNext: 'Next photo',
    closingQuestion: "\"What if I mess it up?\"",
    closing: "That's the question I hear most. So mess up here, for free, and do it for real when you're ready.",
  },
  donate: {
    eyebrow: 'Tip jar',
    titleBefore: 'Buy Andy a ',
    titleEm: 'coffee',
    titleAfter: ' ☕',
    lead: "Self-Custody Academy is free and always will be. Your sats keep the coffee flowing, so I can build new lessons and simulations, keep the site running, and help more people take control of their own Bitcoin.",
    methodLabel: 'Payment method',
    tabLightning: 'Lightning',
    tabOnchain: 'On-chain',
    pickLabel: 'Choose how many coffees',
    cups: [
      { title: 'One coffee', caption: 'Keeps me going for one more lesson.' },
      { title: 'Three coffees', caption: 'Fuels a whole new scenario.' },
      { title: 'Five coffees', caption: 'Legendary. You are a self-custody hero.' },
    ],
    customLabel: 'Or choose your own amount',
    messageLabel: 'Leave a note (optional)',
    messagePlaceholder: 'Keep stacking!',
    submit: 'Send {sats} sats',
    loading: 'Creating invoice…',
    errorGeneric: "Couldn't create an invoice right now. You can still use the QR code below to send any amount.",
    errorLimits: 'Please choose between {min} and {max} sats.',
    invoiceQrAlt: 'Lightning invoice QR code',
    scanHint: 'Scan with any Lightning wallet, or copy the invoice.',
    copyInvoice: 'Copy invoice',
    copied: 'Copied!',
    openWallet: 'Open in wallet',
    paidThanks: 'Paid? Thank you so much! 🧡',
    startOver: 'Choose a different amount',
    anyAmountTitle: 'Pay any amount',
    anyAmountBody: 'Prefer to choose the amount in your wallet? Scan this QR code or copy my Lightning address.',
    staticQrAlt: "QR code for Andy's Lightning address",
    onchainTitle: 'Send on-chain',
    onchainBody: 'Scan with any bitcoin wallet or copy the address below. Best for larger amounts, since network fees apply.',
    onchainQrAlt: "QR code for Andy's bitcoin address",
    onchainThanks: 'Every sat counts. Thank you! 🧡',
    note: 'Every sat goes straight to my wallet. No accounts, no tracking, nothing is stored here.',
  },
  contact: {
    eyebrow: 'Contact',
    titleBefore: "I'd love to ",
    titleEm: 'hear from you',
    titleAfter: '.',
    intro: 'Have a question, feedback on a lesson, or spotted a bug? Get in touch.',
    nameLabel: 'Name',
    emailLabel: 'Email',
    messageLabel: 'Message',
    submit: 'Send message',
    sending: 'Sending…',
    sentTitle: 'Message sent!',
    sentBody: "Thanks for reaching out. I'll get back to you by email.",
    sendAnother: 'Send another message',
    errorBody: "Sorry, your message couldn't be sent. Please try again in a moment.",
    note: 'I will never ask for your seed phrase, private keys or passwords. Anyone who does is a scammer.',
  },
  andyIntro: {
    lines: [
      "Hey there! I'm Andy, and I'll teach you how to self-custody your Bitcoin. It takes a little practice — and everything here is simulated, so there's zero risk.",
      "Jump into any lesson that catches your eye, or follow them in order — it's up to you.",
    ],
  },
  andyFinale: {
    lines: [
      "You did it, all seven lessons done! You set up a hardware wallet, stored your recovery phrase, received bitcoin, recovered your wallet, withdrew from an exchange and sent a payment. That's real self-custody.",
      "Going Deeper is up next: passphrases, multisig and air-gapped signing. I'm still building those lessons, so check back soon. Until then, replay any lesson whenever you want a refresher.",
    ],
  },
  pathSelector: {
    title: 'Choose your path',
    subtitle: 'Start with the essential skills, or explore what comes next as your confidence grows.',
    pathsAria: 'Learning paths',
    comingSoon: 'Coming soon',
    fundamentals: 'Fundamentals',
    fundamentalsDesc: 'The essential building blocks of self-custody.',
    fundamentalsTopicsAria: 'Includes',
    fundamentalsTopics: ['Hardware wallet setup', 'Withdrawals', 'Recovery'],
    startLearning: 'Start learning',
    deeper: 'Going Deeper',
    deeperDesc: 'Advanced security for protecting larger amounts.',
    comingSoonLabel: 'Coming soon:',
    deeperIncludes: 'passphrases, multisig setups, air-gapped signing, and more.',
    deeperTopics: ['Passphrases', 'Multisig setups', 'Air-gapped signing'],
  },
  roadmap: {
    label: 'Your learning path',
    pathComplete: 'Path complete',
    progress: '{completed} of {total} lessons complete',
    error: "We couldn't refresh saved progress. Your current view is still available.",
    loading: 'Loading your academy progress…',
    boardAria: '{n}-lesson learning path',
    prevLessons: 'Previous lessons',
    nextLessons: 'More lessons',
    titles: [
      'Set up hardware wallet',
      'Store your recovery phrase',
      'Connect to wallet software',
      'Receiving Bitcoin',
      'Recover hardware wallet',
      'Withdraw Bitcoin from exchange',
      'Sending Bitcoin',
    ],
    descriptions: [
      'Initialize your device and write down your recovery phrase.',
      'Keep your 12 words safe from fire, flood and prying eyes.',
      'Pair your device with an app to see your balance.',
      'Create and check an address, then receive your first bitcoin.',
      'Restore your wallet from the recovery phrase if the device is lost.',
      'Move your coins off the exchange and into your own custody.',
      'Build, check and sign a transaction on your device.',
    ],
    lessonLabel: 'Lesson {n}',
    recommendedNext: 'Recommended next',
    startHere: 'Start here',
    completed: 'Completed',
    replay: 'Replay',
    justCompleted: 'Lesson complete',
    justCompletedAnnounce: 'Lesson {n} complete',
    startLessonCta: 'Start Lesson {n}',
  },
  auth: {
    registerTitle: 'Time to create an account',
    loginTitle: 'Welcome back',
    registerSubtitle: 'Create an account to save your progress.',
    loginSubtitle: 'Pick up right where you left off.',
    errEmailPassword: 'Please enter your email and password.',
    errPasswordShort: 'Password must be at least 6 characters.',
    errPasswordMismatch: 'Passwords do not match.',
    errEmail: 'Please enter your email.',
    resetTitle: 'Reset your password',
    resetSentSubtitle: 'Check your email for a password reset link.',
    resetSubtitle: "Enter your email and we'll send you a link to reset your password.",
    resetSentBefore: "We've sent a password reset link to ",
    resetSentAfter: '. Click the link in the email to set a new password.',
    email: 'Email',
    emailPlaceholder: 'you@example.com',
    password: 'Password',
    passwordPlaceholderNew: 'At least 6 characters',
    passwordPlaceholder: 'Your password',
    confirmPassword: 'Confirm password',
    confirmPlaceholder: 'Re-enter your password',
    pleaseWait: 'Please wait…',
    sendReset: 'Send reset link',
    backToSignIn: 'Back to sign in',
    createAccount: 'Create account',
    signIn: 'Sign in',
    forgot: 'Forgot password?',
    guest: 'Continue as guest',
    haveAccount: 'Already have an account?',
    newHere: 'New to the academy?',
    createAccountLink: 'Create an account',
    newPasswordTitle: 'Set a new password',
    newPasswordSubtitle: 'Choose a new password for your account.',
    newPassword: 'New password',
    showPassword: 'Show password',
    hidePassword: 'Hide password',
    saveNewPassword: 'Save new password',
    confirmTitle: 'Check your email',
    confirmSentBefore: "We've sent a confirmation link to ",
    confirmSentAfter: '. Click it to activate your account. You\'ll be signed in automatically.',
    errInvalidCredentials: 'Incorrect email or password.',
    errUserExists: 'An account with this email already exists. Try signing in instead.',
    errEmailNotConfirmed: 'Please confirm your email first — check your inbox for the link.',
    errSamePassword: 'Your new password must be different from your old one.',
    errEmailInvalid: 'Please enter a valid email address.',
    errRateLimit: 'Too many attempts. Please wait a few minutes and try again.',
    errLinkExpired: 'That link is invalid or has expired. Please request a new one.',
    errGeneric: 'Something went wrong. Please try again.',
  },

  // Lesson 1 — Set up hardware wallet (Andy)
  lesson1: {
    intro: [
      "Let's set up your hardware wallet. Quick refresher: it's a physical device that stores the private keys to your Bitcoin.",
      'Your private keys are what let you spend your Bitcoin — whoever holds them controls it. A secure chip inside the device protects them.',
    ],
    powerOn: "Nice hardware wallet you've got there! Click the power button{icon} to turn it on.",
    readyMenu: "We'll cover these options in later lessons. Let's wrap up for now.",
    factoryReset: "Resetting isn't part of this lesson, so let's leave it and wrap up instead.",
    booting: 'Great — the device is booting up. Hang tight for a moment.',
    menu: 'Next, create a wallet — this is where your device generates your private keys. Press the checkmark button{icon} to choose Create wallet.',
    createIntro: 'First, your device creates a 12-word recovery phrase, which your private keys come from. Press{icon} to continue.',
    createWords: [
      'This is your 12-word recovery phrase. Write it on paper — never photograph it or type it into a computer.',
      'Keep it somewhere safe and private, and never share it with anyone. Whoever gets it can steal your Bitcoin. Press{icon} to continue.',
    ],
    createQuiz: "Now prove you wrote it down. Pick the correct word for the position shown, then press{icon}. For convenience, I've kept a copy of your words on this paper{paper}.",
    paperWords: 'Here are your 12 words: {words}',
    showPhrase: 'Show your paper',
    hidePhrase: 'Hide your paper',
    createDone: [
      "Nice work — your wallet is created! Remember, your Bitcoin doesn't live on this device. It stays on the blockchain.",
      'The device just holds the private keys that let you spend it.',
    ],
    recoverLater: "We'll cover wallet recovery later. Select Create Wallet for now.",
    sendBlocked: "Signing transactions isn't part of this lesson — you'll learn it later.",
    knowledgePrompts: ['Before you go, one quick question.'],
    questions: [
      {
        question: 'Where should you keep your recovery phrase?',
        options: {
          photo: 'In a photo on your phone',
          paper: 'On paper, somewhere private',
          phone: 'In a notes app',
        },
        correctLine: 'Right. Anyone with those 12 words controls your Bitcoin.',
      },
    ],
    // TEST (/lesson1-test): the device starts in its box.
    unbox: {
      arrive: 'Your hardware wallet just arrived. Click the box to open it.',
      opened: "Inside: your device, a USB cable and a blank recovery sheet. You'll write your 12 words on the sheet.",
      scam: "If the sheet already has words on it, or the device is already set up, it's a scam. Don't use it.",
      createWords0: 'This is your 12-word recovery phrase. Write it on your recovery sheet — never photograph it or type it into a computer.',
      createQuiz: "Now prove you wrote it down. Pick the correct word for the position shown, then press{icon}. Your recovery sheet is here{paper}.",
      boxAria: 'Open the box',
      sheetTitle: 'Recovery sheet',
      trayAlt: 'The open box: the device, a USB cable and a blank recovery sheet with 12 numbered lines',
      showSheet: 'Show your recovery sheet',
      hideSheet: 'Hide your recovery sheet',
    },
  },

  // Lesson 2 — Store your recovery phrase (no device: Andy reacts to hiding spots in a room).
  lesson2: {
    intro: [
      "You wrote your recovery phrase on paper. Your device can be replaced, but those 12 words can't.",
      'So keep them on paper only. Never take a photo of them or type them into anything.',
    ],
    spots: {
      intro: "Here's a typical home. Where would you keep your paper{icon}? Drag it to a spot, or tap one.",
      roomAria: 'A room with a window, a desk, a backpack on a hook, a bookshelf, a safe and a fridge',
      paperAria: 'Your recovery phrase paper. Drag it to a spot, or tap a spot.',
      names: {
        backpack: 'Backpack',
        fridge: 'Fridge door',
        book: 'Inside a book',
        safe: 'Fireproof safe',
        relative: "A relative's home",
      },
      verdicts: {
        risky: 'Risky',
        okay: 'Okay',
        good: 'Good',
      },
      reactions: {
        backpack: 'It goes everywhere you go. So it can get lost, stolen or looked through.',
        fridge: 'Everyone who visits will see it. Never leave it on display.',
        book: "Guests won't find it, so that's fine against theft. But books burn, and they get given away in a clear-out.",
        safe: 'Good choice. Locked, and built to survive a fire. Bolt it down if you can.',
        relative: 'It survives a fire at your home. But whoever holds it can take your bitcoin, even your relatives.',
      },
    },
    knowledgePrompts: ['Before you go, one quick question.'],
    questions: [
      {
        question: 'Why is a fireproof safe a good spot?',
        options: {
          hidden: "It's locked, and it survives a fire",
          unopenable: 'Nobody can ever open it',
          carry: 'You can take it everywhere',
        },
        correctLine: 'Right. Locked away, and tough enough for a fire.',
      },
    ],
  },

  // Lesson 3 — Connect to wallet software. Andy teaches it alone (`solo`); with
  // Maria switched on (src/lib/mentors.ts) Andy hands over to her instead.
  lesson3: {
    solo: [
      "Now let's connect your hardware wallet to a wallet software — a laptop app for viewing your wallet's balance, history and payments.",
      "You already have one installed called Cairn. Let's open it and take a look.",
    ],
    andy: [
      "Now let's connect your hardware wallet to a wallet software. Maria is our expert here, so I'll hand you over to her!",
    ],
    maria: [
      "Hi, I'm Maria! I'll help you safely connect your device to a wallet software — a laptop app for viewing your wallet's balance, history and payments.",
      "You already have one installed called Cairn. Let's open it and take a look.",
    ],
    walletWaiting: "Let's wait for it to finish initializing.",
    walletIntro: "Cairn is open, but it has no wallet yet. Since we're setting up your hardware wallet for the first time, click New Wallet.",
    walletName: "Give your wallet a name so you can recognize it later — anything works, like 'Savings'. Then click CREATE WALLET.",
    walletSettings: [
      'This is the Settings tab. Single Signature means one key — the one on your hardware wallet — is all it takes to spend from this wallet.',
      'Native SegWit is the modern address format: addresses start with bc1 and cost less in fees. Both defaults are right for you, so leave them as they are.',
    ],
    deviceArrival: "Under Keystores, Cairn asks where this wallet's keys come from. Ours live on the hardware wallet, so let's plug it in.",
    connectDevice: 'Your hardware wallet is plugged in. Click CONNECT HARDWARE WALLET under Keystores to send the pairing request.',
    devicePrompt: 'Now confirm the pairing request on your hardware wallet by pressing the checkmark button.',
    // Phones show one device at a time: these three ask the learner to switch views.
    // Phones: Maria has just said "Paired", so the keystore explanation doesn't repeat it.
    keystoreReadMobile: 'Cairn read three things from your device. The master fingerprint identifies your hardware wallet, and the derivation path tells Cairn where your addresses live.',
    connectDeviceMobile: 'Now click CONNECT HARDWARE WALLET under Keystores to send the pairing request.',
    headToDevice: 'One end of the cord is now plugged into your laptop. Tap HARDWARE WALLET to plug the other end into your device.',
    devicePlugged: 'The cord is in, so your hardware wallet is now connected to your laptop. Tap WALLET SOFTWARE to go back to Cairn.',
    pairingSent: 'Cairn has sent a pairing request to your hardware wallet. Tap HARDWARE WALLET to answer it.',
    devicePaired: 'Paired. Tap WALLET SOFTWARE to see what Cairn read from your hardware wallet.',
    keystoreDetails: [
      'Paired! Cairn read three things from your device. The master fingerprint identifies your hardware wallet, and the derivation path tells Cairn where your addresses live.',
      'The xpub lets Cairn see your balance and create addresses — but it can never spend. Your private keys never leave the device.',
    ],
    openTransactions: "Now let's look at your wallet's history. Click the Transactions tab.",
    connected: "Empty for now — that's normal for a brand-new wallet. From here on, this tab shows your balance and every payment you receive or send.",
    knowledgePrompts: ['Before you go, one quick question.'],
    questions: [
      {
        question: 'Cairn is paired with your device. What can it do?',
        options: {
          view: 'See your balance',
          reset: 'Reset your hardware wallet',
          phrase: 'See your recovery phrase',
        },
        correctLine: "Right. It can watch, but it can't control your hardware wallet.",
      },
    ],
  },

  // Lesson 4 — Receiving Bitcoin (taught by the wallet-lessons mentor)
  lesson4: {
    intro: [
      "Let's walk through receiving Bitcoin with your hardware wallet. Remember: your Bitcoin lives on the blockchain, not inside the device.",
      "Your hardware wallet's main job is just to hold your private keys so you can safely access and control those funds.",
    ],
    goReceive: "First, open the Receive tab in Cairn — that's where you'll get your receive address.",
    verifyRule: "This is your receive address. Before copying it, let's prove it really came from your device — press 'Verify address on device' below it.",
    compareCheck: 'Your device now shows the address. If it matches the one in the wallet software, press the checkmark button{icon} on the device.',
    copyNow: "Verified — the address genuinely came from your device. Now press 'Copy address' to copy it.",
    // Phones show one device at a time: these lines ask the learner to switch views.
    verifySent: 'Cairn has sent the address to your hardware wallet. Tap HARDWARE WALLET to check it there.',
    compareCheckMobile: 'Your device now shows the address. Make sure it matches the one in Cairn — you can switch between the two. If it matches, press the checkmark on the device.',
    verifiedMobile: 'Verified — the address genuinely came from your device. Tap WALLET SOFTWARE to copy it.',
    copyNowMobile: "Now press 'Copy address' to copy it.",
    copyTooEarly: 'Not yet — verify it on your device first. Malware can swap a copied address, so only copy once it checks out.',
    verifyReject: "Good instinct — if they didn't match, you'd press X to reject it and never use that address. These match, so press the checkmark.",
    handOver: 'Now paste the address and send it to me so I can send you some Bitcoin.',
    warn: "That doesn't match the address your device verified. Copy it again from the wallet and send it to me.",
    openTx: 'Open the Transactions tab in your wallet to watch for it.',
    waiting: 'It should show up in a few seconds. Payments take about 10 minutes to confirm.',
    finished: "And there it is — 0.1 BTC received! Share an address, verify it on your device, and watch the payment arrive. Lesson complete.",
    sending: [
      "Got it! I'm sending you 0.1 BTC now — it's on its way.",
    ],
    chatPlaceholder: 'Paste the receive address…',
    pasteFallback: 'Paste here with Ctrl+V or ⌘V…',
    chatAria: 'Paste the receive address',
    pasteAria: 'Paste from clipboard',
    sendAria: 'Send address to {name}',
    knowledgePrompts: ['Before you go, one quick question.'],
    questions: [
      {
        question: 'Why check the address on your device?',
        options: {
          match: 'To catch a swapped address',
          faster: 'To make it arrive faster',
          fee: 'To lower the fee',
        },
        correctLine: 'Right. Malware can swap an address, but not what your device shows.',
      },
    ],
  },

  // Lesson 5 — Recover hardware wallet (Andy)
  lesson5: {
    intro: [
      "Now let's cover one of the most overlooked skills in self-custody: recovering your wallet if your device is lost, stolen or destroyed.",
      "Your recovery phrase is universal — it works on most hardware wallets. Let's go back to your device and I'll show you how.",
    ],
    handover: 'First, we need a factory reset to wipe the device clean. Go to Settings to start.',
    recoverIntro: [
      'On the next screen, you will be asked to input each word of your recovery phrase.',
      'Lost your copy? This simulation lets you view it, but in real life no one can help you if you lose it. Always keep a paper copy.',
      'To view it, press the button with the paper symbol{icon} below my portrait.',
    ],
    recoverType: 'Type each word, or use Up/Down to pick a letter or suggested word. Press X to backspace.',
    walletMenu: 'Select Settings to reset the device to factory settings.',
    walletSettings: 'A factory reset erases everything — the device will forget your wallet. Only the recovery phrase you wrote down can restore it. Press{icon} to continue.',
    walletResetWarn: "Don't worry — the 0.1 BTC you received lives on the blockchain, not on the device. As long as you've written down your recovery phrase, it's safe. Press{icon} to continue.",
    walletResetConfirm: "Last warning: be completely sure your recovery phrase is written down. I can't stress this enough.",
    walletResetCancelled: "Nothing was erased — your wallet is still on the device. Head back into Settings when you're ready.",
    walletResetDone: 'The device is wiping itself clean. Let it finish and restart.',
    walletBooting: "It's coming back up as a fresh, empty device. One moment.",
    walletWiped: "The device is blank now, just like new out of the box. Let's practice recovering — select Recover wallet.",
    walletRecoverDone: 'Your wallet is restored, and so is your access to that 0.1 BTC. Keep your recovery phrase safe and your Bitcoin is never lost — it works on any compatible device.',
    walletRecoverCelebrate: "Great job recovering your wallet! You just did something most Bitcoin owners never practice. Let's wrap this up!",
    walletSendBlocked: "Signing transactions isn't part of this lesson. Stick with Settings so we can reset the device and practise recovering it.",
    words: 'Here are your 12 words: {words}',
    wordsPractice: "Since you skipped Lesson 1, I made a practice recovery phrase for this wallet. Here are your 12 words: {words}",
    wordsMissing: 'I could not find your simulation phrase. You may need to redo Lesson 1 to generate a new wallet.',
    showPhrase: 'Show recovery phrase',
    hidePhrase: 'Hide recovery phrase',
    knowledgePrompts: ['Before you go, one quick question.'],
    questions: [
      {
        question: 'Your device breaks. What happens to your Bitcoin?',
        options: {
          safe: "It's safe, restore it with your phrase",
          gone: "It's lost forever",
          company: 'The maker sends it back',
        },
        correctLine: 'Right. It lives on the blockchain, and your phrase restores it anywhere.',
      },
    ],
  },

  // Lesson 6 — Withdraw from exchange (taught by the wallet-lessons mentor)
  lesson6: {
    intro: [
      'Time to take your Bitcoin off the exchange. While it sits there, the exchange holds the keys — not you.',
      "You have 0.05 BTC on BitExchange, on your phone. Let's move it into your own wallet, where only you hold the keys.",
    ],
    goReceive: 'First, you need an address to withdraw to. Open the Receive tab in Cairn.',
    freshAddress: 'Cairn gives you a fresh receive address for every payment. Using a new one each time makes your payments harder to link together.',
    verifyRule: "Before you use it, check it really came from your device — press 'Verify address on device'.",
    compareCheck: 'Your device now shows the address. If it matches the one in Cairn, press the checkmark button{icon} on the device.',
    // Phones show one device at a time: these lines ask the learner to switch views.
    verifySent: 'Cairn has sent the address to your hardware wallet. Tap HARDWARE WALLET to check it there.',
    compareCheckMobile: 'Your device now shows the address. Make sure it matches the one in Cairn — you can switch between the two. If it matches, press the checkmark on the device.',
    verifyReject: "Good instinct — if they didn't match, you'd press X to reject it and never use that address. These match, so press the checkmark.",
    goExchange: "Verified. Now on your phone, tap the scan button{icon} in BitExchange's Send to address field and point the camera at the QR code in Cairn.",
    goExchangeMobile: 'Verified. Now pick up your phone — tap PHONE to open BitExchange.',
    scanPrompt: 'Tap the scan button{icon} in the Send to address field, then point the camera at the QR code on your laptop screen.',
    typeInstead: 'You could type it, but 42 characters by hand is asking for a mistake. Tap the scan button{icon} instead.',
    scanned: 'Scanned. Still, check that the address on the exchange matches the one in Cairn, the address your device just verified — at least the first and last few characters.',
    enterAmount: 'In the Withdraw amount field, type 0.05 to send your full balance, or tap MAX.',
    amountCorrection: 'The amount to withdraw should be 0.05 BTC. Type 0.05 or tap MAX to continue.',
    readyToWithdraw: 'Alright. Now tap Withdraw to send your Bitcoin to your own wallet.',
    exchangeConfirm: "Review carefully: the address on the exchange must match the one from your device. Once confirmed, the transaction can't be cancelled.",
    exchangeSuccess: "Done! The exchange has sent your Bitcoin. Let's watch it arrive in your wallet.",
    openTx: 'Open the Transactions tab in Cairn to watch for it.',
    openTxMobile: 'Tap WALLET SOFTWARE, then open the Transactions tab to watch for it.',
    waiting: 'It should show up in a few seconds. Real payments take about 10 minutes to confirm.',
    finished: "There it is — 0.04998 BTC, a little under 0.05 because the network fee came out of the amount. Your balance is now 0.14998 BTC, and it's in your custody.",
    knowledgePrompts: ['Before you go, one quick question.'],
    questions: [
      {
        question: 'Why scan the QR code instead of typing?',
        options: {
          fee: 'It lowers the fee',
          typo: 'No risk of typos',
          faster: 'It confirms faster',
        },
        correctLine: 'Right. One wrong character can send your Bitcoin away for good.',
      },
    ],
  },

  // Lesson 7 — Sending Bitcoin (taught by the wallet-lessons mentor)
  lesson7: {
    intro: [
      "Let's send Bitcoin from your hardware wallet. The wallet software prepares the transaction, and your hardware wallet signs and approves it.",
      "I'll give you my receive address so you can send me {amount} BTC. Let me show you how!",
    ],
    openSend: 'Open the Send tab in the wallet software to get started.',
    enterAddress: "In the Pay to field, paste the recipient's address. Here's mine below — copy it and paste it there.",
    addressWrong: "That address doesn't look right. One wrong character sends your Bitcoin to someone else permanently. Paste my exact address from below.",
    enterLabel: "It's good practice to label transactions so you remember what they were for. Type a label in the Label field.",
    enterAmount: 'Now in the Amount field, enter {amount} BTC.',
    explainFees: 'Before sending, choose a transaction fee, also called a miner fee. It pays the network to process your payment — a higher fee confirms faster, but costs more.',
    selectFee: "Choose the Medium fee option, then click 'Review transaction' to build the payment.",
    reviewTx: 'Check the recipient, amount and fee carefully. If everything matches, send the transaction to your hardware wallet for its own review.',
    hardwareReview: 'Now check each detail on the hardware wallet screen. Press the checkmark to step through the recipient, amount and fee, then confirm the payment.',
    txSent: 'Approved and broadcast! Open the Transactions tab to see your payment.',
    // Phones show one device at a time: these lines ask the learner to switch views.
    sentToDevice: 'Cairn has sent the payment to your hardware wallet for review. Tap HARDWARE WALLET to check it there.',
    hardwareReviewMobile: 'Compare the recipient, amount and fee on the device with Cairn — switch between them as often as you like. Press the checkmark to step through, then confirm the payment.',
    txSentDevice: 'Approved and broadcast! Tap WALLET SOFTWARE to go back to Cairn.',
    txSentMobile: 'Now open the Transactions tab to see your payment.',
    amountWrong: "That's not the amount I asked for. Change the Amount to exactly {amount} BTC.",
    maxNudge: 'MAX fills in your whole balance minus the fee — handy for emptying a wallet. I only need {amount} BTC, so type that instead.',
    sendReject: "Good instinct — if anything looked wrong, X would cancel it and nothing would be sent. Everything checks out, so press the checkmark.",
    finished: "There it is. Remember the habit: check the address, amount and fee on your hardware wallet's screen before you approve.",
    copyAddressAria: "Copy {name}'s address",
    knowledgePrompts: ['Before you go, one quick question.'],
    questions: [
      {
        question: "Why approve on your hardware wallet's screen?",
        options: {
          verify: 'To check the real details',
          backup: 'To back up the payment',
          speed: 'To send it faster',
        },
        correctLine: "Right. Trust the device's screen. If anything's off, don't confirm.",
      },
    ],
  },

  // Tappable jargon in mentor lines. `phrase` is the term's exact wording in the
  // line it's attached to, in this locale, so each language finds its own words.
  terms: {
    close: 'Close',
    gotIt: 'Got it',
    // Lesson 1, intro[1].
    secureChip: {
      title: 'Secure chip',
      phrase: 'secure chip',
      body: [
        'A special chip built to keep secrets, like the ones in bank cards and passports.',
        "Even if someone steals your device and takes it apart, it's very hard to get your private keys out.",
      ],
    },
    // Lesson 1, createDone[0].
    blockchain: {
      title: 'Blockchain',
      phrase: 'blockchain',
      body: ['A public record of where every bitcoin is, kept by thousands of computers worldwide.'],
    },
    // Lesson 3, keystoreDetails[1].
    privateKey: {
      title: 'Private key',
      phrase: 'private keys',
      body: ['A secret number that lets you spend your bitcoin. Whoever has it controls the coins.'],
    },
    // Lesson 4, goReceive.
    address: {
      title: 'Receive address',
      phrase: 'receive address',
      body: ['Like an account number you share to get paid. You can use a new one every time.'],
    },
    // Lessons 3 and 5, waiting.
    confirm: {
      title: 'Confirmation',
      phrase: 'confirm',
      body: ["When your payment is added to the blockchain. After that, it can't be undone."],
    },
    // Lesson 6, finished.
    networkFee: {
      title: 'Network fee',
      phrase: 'network fee',
      body: ['A small fee paid to the computers that add your payment to the blockchain.'],
    },
    // Lesson 7, intro[0].
    signing: {
      title: 'Signing',
      phrase: 'signs',
      body: ['Your device uses your private key to prove the payment is from you. The key never leaves.'],
    },
    // Lesson 7, txSent and txSentDevice.
    broadcast: {
      title: 'Broadcast',
      phrase: 'broadcast',
      body: ['Sending your signed payment out to the whole Bitcoin network.'],
    },
  },
} as const;

type Widen<T> = T extends string ? string : { readonly [K in keyof T]: Widen<T[K]> };

/** The shape every locale must provide: same keys and list lengths as English, any text. */
export type Dictionary = Widen<typeof en>;

export default en as Dictionary;
