/**
 * Untata 极简信任协议与声明（写给用户看，拒绝法务黑话）
 * 覆盖 4 大语系：zh, zh-TW, en, ja
 */

export const LEGAL_DOCS = {
  zh: {
    guide: {
      title: '玩法',
      subtitle: '不评判对错，只看有多少人和你听过同一句话。',
      items: [
        {
          heading: '1. 写下一句原话，或轻点四周词条',
          body: '写下那句让你反复琢磨的原话，也可以直接点一下背景里飘过的词条。',
        },
        {
          heading: '2. 看看有多少人和你一样',
          body: '提交后，看看有多少人听过类似的话，也看看大家还写下了哪些真实的回答；轻点任意一句还能留下一声回响。',
        },
        {
          heading: '3. 大家一起把词库养大',
          body: '如果有很多人不约而同写到同一句新话，它就会慢慢长进这里的词库；点「叫人一起来写」还能保存一张适合发出去的卡片。',
        },
      ],
    },
    privacy: {
      title: '匿名与隐私承诺',
      subtitle: '你的表达属于你，我们绝不追踪你的真实身份。',
      items: [
        {
          heading: '1. 零账号体系',
          body: 'Untata 无需注册登录。我们不收集手机号、邮箱、微信或任何能识别你个人身份的信息（Zero PII）。',
        },
        {
          heading: '2. 加密防刷票',
          body: '为了防止恶意重复投票，我们仅在本地生成一个匿名的随机凭据，并以单向加盐哈希（SHA-256）存储。没有任何人（包括我们）能反推你的真实设备或网络身份。',
        },
        {
          heading: '3. 绝不出售数据',
          body: '你输入的原话仅用于统计当期话题的共鸣比例分布，绝不会用于商业广告画像，亦绝不转售给任何第三方。',
        },
      ],
    },
    terms: {
      title: '共识公约与免责声明',
      subtitle: '纯粹的情感切片，属于每一个真诚表达的人。',
      items: [
        {
          heading: '1. 非心理或医疗建议',
          body: 'Untata 只是记录群体共鸣的镜头，呈现的是大众统计分布，不构成任何专业心理咨询、情感挽回或医疗指导。',
        },
        {
          heading: '2. 保护他人隐私红线',
          body: '请勿在原话中包含他人的真实姓名、电话号码、社交账号或家庭住址。包含此类隐私侵犯的内容将被系统自动拦截过滤。',
        },
        {
          heading: '3. 保持真诚与克制',
          body: '这里不评判对错，亦不作说教。请真诚写下你在亲密关系中真实听过的那句话。',
        },
      ],
    },
  },
  'zh-TW': {
    guide: {
      title: '玩法',
      subtitle: '不評判對錯，只看有多少人和你聽過同一句話。',
      items: [
        {
          heading: '1. 寫下一句原話，或輕點四周詞條',
          body: '寫下那句讓你反覆琢磨的原話，也可以直接點一下背景裡飄過的詞條。',
        },
        {
          heading: '2. 看看有多少人和你一樣',
          body: '送出後，看看有多少人聽過類似的話，也看看大家還寫下了哪些真實的回答；輕點任意一句還能留下一聲迴響。',
        },
        {
          heading: '3. 大家一起把詞庫養大',
          body: '如果有很多人不約而同寫到同一句新話，它就會慢慢長進這裡的詞庫；點「叫人一起來寫」還能保存一張適合發出去的卡片。',
        },
      ],
    },
    privacy: {
      title: '匿名與隱私承諾',
      subtitle: '你的表達屬於你，我們絕不追蹤你的真實身分。',
      items: [
        {
          heading: '1. 零帳號體系',
          body: 'Untata 無需註冊登入。我們不收集手機號、信箱、LINE 或任何能識別你個人身分的資訊（Zero PII）。',
        },
        {
          heading: '2. 加密防刷票',
          body: '為了防止惡意重複投票，我們僅在本地生成一個匿名的隨機憑據，並以單向加鹽雜湊（SHA-256）儲存。任何人（包括我們）都無法反推你的真實設備或網路身分。',
        },
        {
          heading: '3. 絕不出售數據',
          body: '你輸入的原話僅用於統計當期話題的共鳴比例分布，絕不會用於商業廣告畫像，亦絕不轉售給任何第三方。',
        },
      ],
    },
    terms: {
      title: '共識公約與免責聲明',
      subtitle: '純粹的情感切片，屬於每一個真誠表達的人。',
      items: [
        {
          heading: '1. 非心理或醫療建議',
          body: 'Untata 只是記錄群體共鳴的鏡頭，呈現的是大眾統計分布，不構成任何專業心理諮商、情感挽回或醫療指導。',
        },
        {
          heading: '2. 保護他人隱私紅線',
          body: '請勿在原話中包含他人的真實姓名、電話號碼、社群帳號或地址。包含此類隱私侵犯的內容將被系統自動攔截過濾。',
        },
        {
          heading: '3. 保持真誠與克制',
          body: '這裡不評判對錯，亦不作說教。請真誠寫下你在親密關係中真實聽過的那句話。',
        },
      ],
    },
  },
  en: {
    guide: {
      title: 'About Untata',
      subtitle: 'No advice, no judgment — just what everyone else actually heard.',
      items: [
        {
          heading: '1. Share a real line',
          body: 'Write down the line you kept replaying in your head, or tap any floating phrase around the screen to drop it right in.',
        },
        {
          heading: '2. See who else heard it',
          body: 'Once you submit, see how many people heard something similar alongside everyone else’s real answers. Tap any line to leave an echo.',
        },
        {
          heading: '3. Grow the pool together',
          body: 'When enough people independently write the same new line, it naturally joins the shared pool. Hit Ask others anytime to save a card.',
        },
      ],
    },
    privacy: {
      title: 'Privacy & Anonymity',
      subtitle: 'Your words are yours. We never track who you are.',
      items: [
        {
          heading: '1. Zero Accounts',
          body: 'Untata requires no sign-up. We collect zero personally identifiable information (no names, emails, phones, or social IDs).',
        },
        {
          heading: '2. Cryptographic Anti-Spam',
          body: 'To prevent duplicate votes, we store an anonymous, one-way salted hash (SHA-256). It is mathematically impossible for anyone—including us—to reverse it to your identity.',
        },
        {
          heading: '3. No Selling, No Profiling',
          body: 'Your input is used solely to compute collective consensus distributions. We never sell your data or build commercial ad profiles.',
        },
      ],
    },
    terms: {
      title: 'Consensus Guidelines',
      subtitle: 'A clean emotional archive for honest human reflection.',
      items: [
        {
          heading: '1. Not Professional Advice',
          body: 'Untata is a statistical lens on shared human experiences, not professional therapy, legal counsel, or psychological treatment.',
        },
        {
          heading: '2. Respect Others’ Privacy',
          body: 'Do not submit full names, phone numbers, social handles, or addresses. Entries containing personal dox will be rejected automatically.',
        },
        {
          heading: '3. Honest & Non-judgmental',
          body: 'We offer no advice or judgment. Share the exact line you heard as it truly happened.',
        },
      ],
    },
  },
  ja: {
    guide: {
      title: '遊び方',
      subtitle: '誰かを裁いたり助言したりせず、同じ言葉を聞いた人の多さだけを映します。',
      items: [
        {
          heading: '1. 聞いた言葉をそのまま書く',
          body: '頭から離れない一言をそのまま入力するか、周りに浮かんでいる言葉をクリックしてそのまま使えます。',
        },
        {
          heading: '2. 同じ言葉を聞いた人を見る',
          body: '送信すると、似た言葉を聞いた人の割合やみんなのリアルな回答が見られます。気になる言葉をタップして共鳴を残せます。',
        },
        {
          heading: '3. みんなで言葉を育てる',
          body: '多くの人が同じ新しい言葉を書き込むと、少しずつ共通の言葉として加わっていきます。「みんなにも聞く」からカードも保存できます。',
        },
      ],
    },
    privacy: {
      title: 'プライバシーと匿名性の約束',
      subtitle: 'あなたの言葉はあなたのもの。個人の特定は一切行いません。',
      items: [
        {
          heading: '1. アカウント不要（個人情報ゼロ）',
          body: 'Untataは登録不要です。氏名、メールアドレス、電話番号、SNSアカウントなどの個人情報は一切収集しません。',
        },
        {
          heading: '2. 暗号化による不正投票防止',
          body: '多重投票を防ぐため、不可逆なソルト付きハッシュ（SHA-256）のみを使用します。運営を含め、誰一人としてあなたを特定することはできません。',
        },
        {
          heading: '3. データの売買・広告追跡なし',
          body: '入力された言葉は、当日の共鳴分布の集計にのみ使用されます。第三者への販売や広告トラッキングには一切利用しません。',
        },
      ],
    },
    terms: {
      title: 'コミュニティ規約と免責事項',
      subtitle: '関係性の真実を記録する、静かな共鳴の場。',
      items: [
        {
          heading: '1. 専門的助言ではないこと',
          body: 'Untataは人々の共鳴データを可視化する場であり、専門的なカウンセリングや心理療法、アドバイスを提供するものではありません。',
        },
        {
          heading: '2. 第三者のプライバシー保護',
          body: '本名、電話番号、SNSのID、住所など、他人の個人を特定できる情報は入力しないでください。該当する投稿は自動的に除外されます。',
        },
        {
          heading: '3. 誠実な記録',
          body: '誰かを裁いたり説教したりする場ではありません。あなたが関係性の中で実際に聞いた言葉を、ありのままに共有してください。',
        },
      ],
    },
  },
};
