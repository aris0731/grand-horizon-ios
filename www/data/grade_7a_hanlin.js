// ============================================================================
// 翰林 i 英語（1上）｜七年級上學期 100% 完整課本單字表與課文原文資料庫
// 參考教材：翰林出版《國中 i 英語 1上》(產品編號 1020131)
// 收錄範圍：Starter ~ Unit 6 & Review 1~3（共 290+ 個課本應用字彙、認識字彙、
//          Word Bank 主題單字、課文片語，以及 100% 課本原文 Dialogue & Reading）
// ============================================================================

window.GRADE_7A_HANLIN = {
  id: "g7a",
  gradeNumber: 7,
  semester: "上學期",
  code: "7年級上 (1上)",
  title: "翰林 i 英語（1上）完整課本教材",
  publisher: "翰林出版",
  referenceUrl: "https://books.hanlin.com.tw/product/1020131",
  description: "國一上學期完整 10 大單元（共 293 個課本單字與片語）：100% 對照翰林版課本單字表（應用字彙＋認識字彙＋Word Bank）與課文原文（Dialogue & Reading）。",
  badgeColor: "#ea580c",
  units: [
    // ========================================================================
    // Starter Unit (24 個基礎代名詞、數字與問候字彙)
    // ========================================================================
    {
      id: "g7a_starter",
      code: "Starter",
      title: "Starter Unit：字母、代名詞與基礎問候",
      subtitle: "人稱代名詞主格與所有格、Be動詞直述句、What 詢問姓名、How old 詢問年齡（24 個基礎必備字詞）",
      badgeColor: "#059669",
      vocab: [
        { id: "g7a_s_v1", word: "I / my", reading: "/aɪ/ /maɪ/", pos: "pron.", meaning: "我（主格）／我的（所有格）", example: "Hi, I am Jamie. My name is Jamie.", exampleMeaning: "嗨，我是潔米。我的名字是潔米。", note: "第一人稱單數：主格 I 永遠大寫，搭配 Be 動詞 am。" },
        { id: "g7a_s_v2", word: "you / your", reading: "/ju/ /jʊr/", pos: "pron.", meaning: "你、你們（主格）／你的、你們的（所有格）", example: "What is your name? You are my classmate.", exampleMeaning: "你叫什麼名字？你是我的同學。", note: "第二人稱單複數同形，皆搭配 Be 動詞 are。" },
        { id: "g7a_s_v3", word: "he / his", reading: "/hi/ /hɪz/", pos: "pron.", meaning: "他（主格）／他的（所有格）", example: "He is Zac. His sister is a nurse.", exampleMeaning: "他是柴克。他的姊姊是一位護理師。", note: "第三人稱單數男性，搭配 Be 動詞 is。" },
        { id: "g7a_s_v4", word: "she / her", reading: "/ʃi/ /hɝ/", pos: "pron.", meaning: "她（主格）／她的（所有格）", example: "She is Yuki. Her bag is purple.", exampleMeaning: "她是由紀。她的包包是紫色的。", note: "第三人稱單數女性，搭配 Be 動詞 is。" },
        { id: "g7a_s_v5", word: "it / its", reading: "/ɪt/ /ɪts/", pos: "pron.", meaning: "它、牠（主格）／它的、牠的（所有格）", example: "It is a dog. Its name is Lucky.", exampleMeaning: "牠是一隻狗。牠的名字是來福。", note: "⚠️ its（它的）不加撇號；it's = it is（它是）。" },
        { id: "g7a_s_v6", word: "we / our", reading: "/wi/ /aʊr/", pos: "pron.", meaning: "我們（主格）／我們的（所有格）", example: "We are in Class 701. That's Zac, our new classmate.", exampleMeaning: "我們在 701 班。那是柴克，我們的新同學。", note: "第一人稱複數（含 I 在內的多人，如 You and I），搭配 are。" },
        { id: "g7a_s_v7", word: "they / their", reading: "/ðe/ /ðɛr/", pos: "pron.", meaning: "他們、她們、它們（主格）／他們的（所有格）", example: "They are my parents. Their bedroom is purple.", exampleMeaning: "他們是我的父母。他們的臥室是紫色的。", note: "第三人稱複數（人、動物、物品皆可用 they），搭配 are。" },
        { id: "g7a_s_v8", word: "morning", reading: "/ˋmɔrnɪŋ/", pos: "n.", meaning: "早晨；上午", example: "Good morning, Yuki.", exampleMeaning: "早安，由紀。", note: "in the morning（在早上）。" },
        { id: "g7a_s_v9", word: "afternoon", reading: "/͵æftɚˋnun/", pos: "n.", meaning: "下午；午後", example: "Good afternoon, Mr. Wang.", exampleMeaning: "王老師午安。", note: "in the afternoon（在下午）。" },
        { id: "g7a_s_v10", word: "evening", reading: "/ˋivnɪŋ/", pos: "n.", meaning: "傍晚；晚上", example: "Good evening, Mom and Dad.", exampleMeaning: "爸爸媽媽晚安（傍晚見面問候）。", note: "in the evening（在傍晚/晚上）。" },
        { id: "g7a_s_v11", word: "night", reading: "/naɪt/", pos: "n.", meaning: "夜晚；深夜", example: "Good night! See you tomorrow.", exampleMeaning: "晚安（睡前道別）！明天見。", note: "在夜晚用介系詞 at：at night。" },
        { id: "g7a_s_v12", word: "name", reading: "/nem/", pos: "n.", meaning: "名字；名稱", example: "What is your name? My name is Cody.", exampleMeaning: "你叫什麼名字？我的名字是寇弟。", note: "first name（名）、last name / family name（姓）。" },
        { id: "g7a_s_v13", word: "student", reading: "/ˋstjudnt/", pos: "n.", meaning: "學生", example: "Is Max a student? No, he isn't.", exampleMeaning: "馬克斯是學生嗎？不，他不是。", note: "junior high school student（國中生）。" },
        { id: "g7a_s_v14", word: "teacher", reading: "/ˋtitʃɚ/", pos: "n.", meaning: "老師；教師", example: "My dad is a teacher.", exampleMeaning: "我爸爸是一位老師。", note: "an English teacher（一位英文老師）。" },
        { id: "g7a_s_v15", word: "boy", reading: "/bɔɪ/", pos: "n.", meaning: "男孩", example: "Look at that handsome boy.", exampleMeaning: "你看那位帥氣的男孩。", note: "複數直接加 s：boys。" },
        { id: "g7a_s_v16", word: "girl", reading: "/gɝl/", pos: "n.", meaning: "女孩", example: "How about you, girls?", exampleMeaning: "妳們呢，女孩們？", note: "複數：girls。" },
        { id: "g7a_s_v17", word: "friend", reading: "/frɛnd/", pos: "n.", meaning: "朋友", example: "Yuki and her friends are talking.", exampleMeaning: "由紀和她的朋友們正在聊天。", note: "good friends（好朋友）。" },
        { id: "g7a_s_v18", word: "fine", reading: "/faɪn/", pos: "adj.", meaning: "健康的；美好的；很好", example: "How are you? I'm fine, thank you.", exampleMeaning: "你好嗎？我很好，謝謝你。", note: "常見打招呼回應。" },
        { id: "g7a_s_v19", word: "thank", reading: "/θæŋk/", pos: "v.", meaning: "感謝；道謝", example: "Thank you very much! (= Thanks!)", exampleMeaning: "非常謝謝你！", note: "Thank you = Thanks。" },
        { id: "g7a_s_v20", word: "apple", reading: "/ˋæp!/", pos: "n.", meaning: "蘋果", example: "It is an apple.", exampleMeaning: "它是一顆蘋果。", note: "母音 /æ/ 開頭，單數加 an。" },
        { id: "g7a_s_v21", word: "umbrella", reading: "/ʌmˋbrɛlə/", pos: "n.", meaning: "雨傘", example: "This is an umbrella.", exampleMeaning: "這是一把雨傘。", note: "母音 /ʌ/ 開頭，單數加 an。" },
        { id: "g7a_s_v22", word: "eleven / twelve", reading: "/ɪˋlɛvn/ /twɛlv/", pos: "num.", meaning: "十一 (11) ／ 十二 (12)", example: "I am twelve years old.", exampleMeaning: "我十二歲。", note: "12 的序數去 ve 加 fth → twelfth。" },
        { id: "g7a_s_v23", word: "thirteen / fifteen", reading: "/ˋθɝˋtin/ /ˋfɪfˋtin/", pos: "num.", meaning: "十三 (13) ／ 十五 (15)", example: "She's ten, and I'm thirteen.", exampleMeaning: "她十歲，而我十三歲。", note: "13~19 字尾皆為 -teen。" },
        { id: "g7a_s_v24", word: "twenty / thirty-five", reading: "/ˋtwɛntɪ/ /ˋθɝtɪ faɪv/", pos: "num.", meaning: "二十 (20) ／ 三十五 (35)", example: "My mom is thirty-five years old.", exampleMeaning: "我媽媽三十五歲。", note: "十位數與個位數之間要加連字號 (-)。" }
      ],
      grammar: [
        {
          id: "g7a_s_g1",
          title: "1. 人稱代名詞（主格 vs. 所有格）與 Be 動詞搭配表",
          formula: "I am (my) ｜ You/We/They are (your/our/their) ｜ He/She/It is (his/her/its)",
          explanation: "Starter Unit 核心五張文法卡重點：主格當句子的「主詞」，搭配對應的 Be 動詞 (am / are / is)；所有格後面一定要接「名詞」（如 my name, our new classmate, their bedroom）。",
          examples: [
            { en: "I am Jamie. → My name is Jamie.", zh: "我是潔米。→ 我的名字是潔米。" },
            { en: "He is Zac. → His sister is Sophie.", zh: "他是柴克。→ 他的姊姊是蘇菲。" },
            { en: "We are classmates. → Ms. Lin is our teacher.", zh: "我們是同班同學。→ 林老師是我們的老師。" }
          ],
          tip: "段考陷阱：所有格後面不可以再加冠詞 a / an / the（❌ my a book → ✅ my book）！"
        },
        {
          id: "g7a_s_g2",
          title: "2. 以 What 詢問姓名 & 以 How old 詢問年紀",
          formula: "What is your/his/her name? ｜ How old + am/are/is + 主詞?",
          explanation: "詢問名字用疑問詞 What；詢問年齡用 How old，回答時可說 `主詞 + be + 數字 (+ years old).`",
          examples: [
            { en: "A: What is your name?  B: My name is Yuki. (= I'm Yuki.)", zh: "A：妳叫什麼名字？ B：我的名字是由紀。" },
            { en: "A: How old is your baby brother?  B: He is one year old.", zh: "A：妳的小弟幾歲？ B：他一歲。（1 歲用單數 year）" }
          ],
          tip: "不可把 `What is your name?` 寫成 `Who is your name?`（問名字用 What，問人是誰才用 Who）！"
        }
      ],
      dialogues: [
        {
          id: "g7a_s_d1",
          title: "Starter 課文暖身對話：認識新同學與自我介紹",
          context: "開學第一天，Jamie、Yuki、Zac 與 Cody 在教室互相認識。",
          lines: [
            { speaker: "Jamie", en: "Good morning! I am Jamie. What is your name?", zh: "早安！我是潔米。妳叫什麼名字？" },
            { speaker: "Yuki", en: "Good morning, Jamie! My name is Yuki. Nice to meet you.", zh: "早安，潔米！我的名字是由紀。很高興認識妳。" },
            { speaker: "Jamie", en: "Nice to meet you, too. How old are you, Yuki?", zh: "我也很高興認識妳。由紀，妳幾歲呢？" },
            { speaker: "Yuki", en: "I am thirteen years old. And look, this is our classmate, Cody.", zh: "我十三歲。而且妳看，這位是我們的同學，寇弟。" }
          ]
        }
      ],
      quizzes: [
        {
          id: "g7a_s_q1",
          type: "choice",
          question: "A: ______ is her name?  B: ______ name is Sophie.",
          audioText: "What is her name? Her name is Sophie.",
          options: ["What ; Her", "Who ; She", "What ; She's", "How ; Her"],
          answer: 0,
          explanation: "詢問「名字是什麼」疑問詞用 What；修飾名詞 name 需用女性所有格 Her。"
        },
        {
          id: "g7a_s_q2",
          type: "choice",
          question: "My mom is ______ office worker, and my sister is ______ elementary school student.",
          audioText: "My mom is an office worker, and my sister is an elementary school student.",
          options: ["an ; an", "a ; a", "an ; a", "a ; an"],
          answer: 0,
          explanation: "office (/ɑ/) 與 elementary (/ɛ/) 皆為母音發音開頭，單數冠詞皆用 an。"
        },
        {
          id: "g7a_s_q3",
          type: "unscramble",
          question: "請重組句子：「我的弟弟丹只有一歲大。」",
          audioText: "My baby brother Dan is one year old.",
          words: ["My", "baby", "brother", "Dan", "is", "one", "year", "old."],
          answer: "My baby brother Dan is one year old.",
          explanation: "1 歲使用單數 one year old。"
        }
      ]
    },

    // ========================================================================
    // Unit 1: Who's That Handsome Boy? (完整 35 個課本單字與片語)
    // ========================================================================
    {
      id: "g7a_u1",
      code: "Unit 1",
      title: "Who's That Handsome Boy?",
      subtitle: "完整收錄課本 35 個單字與片語 ‧ 課文原文：Dialogue (At school / In the classroom) & Reading (My Dear Family)",
      badgeColor: "#ea580c",
      vocab: [
        { id: "g7a_u1_v1", word: "handsome", reading: "/ˋhænsəm/", pos: "adj.", meaning: "英俊的；帥氣的", example: "Look at that handsome boy. Who is he?", exampleMeaning: "你看那位帥帥的男生。他是誰？", note: "【課本單字 #1】d 不發音。" },
        { id: "g7a_u1_v2", word: "new", reading: "/nju/", pos: "adj.", meaning: "新的", example: "That's Zac, our new classmate.", exampleMeaning: "他是柴克，我們的新同學。", note: "【課本單字 #2】相反詞：old。" },
        { id: "g7a_u1_v3", word: "classmate", reading: "/ˋklæs͵met/", pos: "n.", meaning: "同班同學", example: "Zac is our new classmate.", exampleMeaning: "柴克是我們的新同學。", note: "【課本單字 #3】class + mate。" },
        { id: "g7a_u1_v4", word: "young", reading: "/jʌŋ/", pos: "adj.", meaning: "年輕的", example: "And the young woman? She's Zac's sister, Sophie.", exampleMeaning: "那位年輕的女士呢？她是柴克的姊姊蘇菲。", note: "【課本單字 #4】相反詞：old（年老的）。" },
        { id: "g7a_u1_v5", word: "woman", reading: "/ˋwʊmən/", pos: "n.", meaning: "女人；女士（複數：women /ˋwɪmɪn/）", example: "Who is that tall woman?", exampleMeaning: "那位高挑的女士是誰？", note: "【課本單字 #5】不規則複數：women。" },
        { id: "g7a_u1_v6", word: "very", reading: "/ˋvɛrɪ/", pos: "adv.", meaning: "非常；很", example: "She's very tall.", exampleMeaning: "她真高。", note: "【課本單字 #6】修飾形容詞。" },
        { id: "g7a_u1_v7", word: "beautiful", reading: "/ˋbjutəfəl/", pos: "adj.", meaning: "美麗的", example: "She's beautiful, too.", exampleMeaning: "她也很漂亮。", note: "【課本單字 #7】同義詞：pretty。" },
        { id: "g7a_u1_v8", word: "too", reading: "/tu/", pos: "adv.", meaning: "也（放肯定句尾）；太…", example: "My dad is a teacher. He's thirty-five, too.", exampleMeaning: "我爸爸是位老師。他也三十五歲。", note: "【課本單字 #8】放句尾表「也」時前加逗號。" },
        { id: "g7a_u1_v9", word: "Nice to meet you.", reading: "/naɪs tu mit ju/", pos: "phr.", meaning: "很高興認識你。", example: "Hi, I'm Zac. Nice to meet you.", exampleMeaning: "嗨，我是柴克。很高興認識你們。", note: "【課本片語 #9】回應：Nice to meet you, too." },
        { id: "g7a_u1_v10", word: "cousin", reading: "/ˋkʌzn/", pos: "n.", meaning: "堂（表）兄弟姊妹", example: "No, he isn't. He's my cousin, Max. Max Banker.", exampleMeaning: "不，他不是。他是我的表哥，馬克斯‧班克。", note: "【課本單字 #10】不分堂表與性別皆用 cousin。" },
        { id: "g7a_u1_v11", word: "really", reading: "/ˋrɪəlɪ/", pos: "adv.", meaning: "真地；確實；真的嗎？", example: "You are really a good friend.", exampleMeaning: "你真是一位好朋友。", note: "【課本單字 #11】Really? 表驚訝「真的嗎？」。" },
        { id: "g7a_u1_v12", word: "year(s) old", reading: "/jɪrz old/", pos: "phr.", meaning: "…歲", example: "She's thirty-five years old, and Dan is one year old.", exampleMeaning: "她三十五歲，而丹一歲。", note: "【課本片語 #12】1 歲用單數 year，2 歲以上用 years。" },
        { id: "g7a_u1_v13", word: "I see.", reading: "/aɪ si/", pos: "phr.", meaning: "我知道了；我明白了。", example: "A: He's a doctor.  B: I see.", exampleMeaning: "A：他是一位醫生。 B：我明白了。", note: "【課本片語 #13】等於 I understand。" },
        { id: "g7a_u1_v14", word: "uncle", reading: "/ˋʌŋk!/", pos: "n.", meaning: "叔；伯；舅；姑丈；姨丈", example: "My uncle is a police officer.", exampleMeaning: "我的叔叔是一位警察。", note: "【課本單字 #14】母音開頭：an uncle。" },
        { id: "g7a_u1_v15", word: "aunt", reading: "/ænt/", pos: "n.", meaning: "姑；姨；伯母；嬸嬸；舅媽", example: "My aunt is a writer.", exampleMeaning: "我的姑姑是一位作家。", note: "【課本單字 #15】母音開頭：an aunt。" },
        { id: "g7a_u1_v16", word: "wife", reading: "/waɪf/", pos: "n.", meaning: "妻子；太太（複數：wives）", example: "His wife is an office worker.", exampleMeaning: "他的太太是一位上班族。", note: "【課本單字 #16】複數去 fe 加 ves → wives。" },
        { id: "g7a_u1_v17", word: "daughter", reading: "/ˋdɔtɚ/", pos: "n.", meaning: "女兒", example: "Jamie is Mr. and Mrs. Banker's daughter.", exampleMeaning: "潔米是班克先生與太太的女兒。", note: "【課本單字 #17】gh 不發音。" },
        { id: "g7a_u1_v18", word: "husband", reading: "/ˋhʌzbənd/", pos: "n.", meaning: "丈夫；先生", example: "Her husband is a great cook.", exampleMeaning: "她的丈夫是一位很棒的廚師。", note: "【課本單字 #18】對應詞：wife。" },
        { id: "g7a_u1_v19", word: "son", reading: "/sʌn/", pos: "n.", meaning: "兒子", example: "Dan is their one-year-old son.", exampleMeaning: "丹是他們一歲大的兒子。", note: "【課本單字 #19】與 sun 同音。" },
        { id: "g7a_u1_v20", word: "singer", reading: "/ˋsɪŋɚ/", pos: "n.", meaning: "歌手", example: "Is your sister a singer?", exampleMeaning: "你的姊姊是一位歌手嗎？", note: "【課本單字 #20】Word Bank 職業字彙。" },
        { id: "g7a_u1_v21", word: "office worker", reading: "/ˋɔfɪs ˋwɝkɚ/", pos: "n.", meaning: "上班族；辦公室職員", example: "My mom is an office worker. She's thirty-five years old.", exampleMeaning: "我媽媽是位上班族。她三十五歲。（課文 Reading 原句）", note: "【課本單字 #21】母音開頭：an office worker。" },
        { id: "g7a_u1_v22", word: "housewife", reading: "/ˋhaʊs͵waɪf/", pos: "n.", meaning: "家庭主婦（複數：housewives）", example: "My grandmother is a housewife.", exampleMeaning: "我的奶奶是一位家庭主婦。", note: "【課本單字 #22】複數為 housewives。" },
        { id: "g7a_u1_v23", word: "police officer", reading: "/pəˋlis ˋɔfɪsɚ/", pos: "n.", meaning: "警察", example: "His brother is a police officer.", exampleMeaning: "他的哥哥是一位警察。", note: "【課本單字 #23】Word Bank 職業字彙。" },
        { id: "g7a_u1_v24", word: "writer", reading: "/ˋraɪtɚ/", pos: "n.", meaning: "作家；作者", example: "My aunt is a famous writer.", exampleMeaning: "我的阿姨是一位知名作家。", note: "【課本單字 #24】w 不發音。" },
        { id: "g7a_u1_v25", word: "dear", reading: "/dɪr/", pos: "adj.", meaning: "親愛的", example: "Hi, I'm Jamie, and this is my dear family. My family is very dear to me.", exampleMeaning: "嗨，我是潔米，這是我親愛的家庭。我和我的家人很親近。（課文 Reading 原句）", note: "【課本單字 #25】be dear to + 人（對某人而言很珍貴/親近）。" },
        { id: "g7a_u1_v26", word: "family", reading: "/ˋfæməlɪ/", pos: "n.", meaning: "家庭；家人", example: "We are a family of five.", exampleMeaning: "我們是五個人組成的家庭。（課文 Reading 原句）", note: "【課本單字 #26】🔥 課文必考片語：a family of five（五口之家）！" },
        { id: "g7a_u1_v27", word: "elementary school", reading: "/͵ɛləˋmɛntərɪ skul/", pos: "n.", meaning: "國民小學（國小）", example: "My sister is an elementary school student.", exampleMeaning: "我妹妹是位國小生。（課文 Reading 原句）", note: "【課本單字 #27】母音開頭加 an。" },
        { id: "g7a_u1_v28", word: "junior high school", reading: "/ˋdʒunjɚ haɪ skul/", pos: "n.", meaning: "國民中學（國中）", example: "I'm a junior high school student.", exampleMeaning: "我是一位國中生。（課文 Reading 原句）", note: "【課本單字 #28】對應國小 elementary school。" },
        { id: "g7a_u1_v29", word: "baby", reading: "/ˋbebɪ/", pos: "n.", meaning: "嬰兒；年幼的（複數：babies）", example: "And my baby brother, Dan, is one year old.", exampleMeaning: "而我的小弟弟，丹，一歲。（課文 Reading 原句）", note: "【課本單字 #29】baby brother（年幼的小弟）。" },
        { id: "g7a_u1_v30", word: "How old...?", reading: "/haʊ old/", pos: "phr.", meaning: "幾歲…？", example: "How old is your sister? She's ten.", exampleMeaning: "你妹妹幾歲？她十歲。", note: "【課本片語 #30】詢問年齡必考句型。" },
        { id: "g7a_u1_v31", word: "nurse", reading: "/nɝs/", pos: "n.", meaning: "護理師；護士", example: "She's Zac's sister, Sophie. She's a nurse.", exampleMeaning: "她是柴克的姊姊蘇菲。她是一位護理師。（課文 Dialogue 原句）", note: "【課文核心字 #31】Dialogue Part 1 職業。" },
        { id: "g7a_u1_v32", word: "doctor", reading: "/ˋdɑktɚ/", pos: "n.", meaning: "醫生", example: "No, he isn't. He's a doctor.", exampleMeaning: "不，他不是。他是一位醫生。（課文 Dialogue 原句）", note: "【課文核心字 #32】Dialogue Part 2 職業。" },
        { id: "g7a_u1_v33", word: "cook", reading: "/kʊk/", pos: "n. / v.", meaning: "廚師 (n.)；煮飯 (v.)", example: "Our father is a handsome cook.", exampleMeaning: "我們的爸爸是一位帥氣的廚師。", note: "【Word Bank #33】廚師是 cook（cooker 是炊具）。" },
        { id: "g7a_u1_v34", word: "tall", reading: "/tɔl/", pos: "adj.", meaning: "高的", example: "She's very tall.", exampleMeaning: "她非常高。（課文 Dialogue 原句）", note: "【課文核心字 #34】相反詞：short（矮的）。" },
        { id: "g7a_u1_v35", word: "brother / sister", reading: "/ˋbrʌðɚ/ /ˋsɪstɚ/", pos: "n.", meaning: "兄、弟 ／ 姊、妹", example: "Who's this, Jamie? Is he your brother?", exampleMeaning: "潔米，這一位是誰？他是妳的兄弟嗎？（課文 Dialogue 原句）", note: "【課文核心字 #35】家庭成員基本稱謂。" }
      ],
      grammar: [
        {
          id: "g7a_u1_g1",
          title: "1. Be 動詞的否定句、疑問句與「肯定簡答不可縮寫鐵則」",
          formula: "否定：am not / isn't / aren't ｜ 疑問：Am/Are/Is + 主詞...? ｜ 肯定簡答：Yes, 主詞 + am/are/is.（絕不縮寫！）",
          explanation: "將 Be 動詞移到主詞前面即可形成 Yes/No 問句。回答時：(1) 簡答主詞必用代名詞 (I/you/he/she/it/we/they)；(2) 肯定簡答結尾絕對不可以縮寫！",
          examples: [
            { en: "Zac: Is he your brother?  Jamie: No, he isn't. He's my cousin, Max. (課文原句)", zh: "柴克：他是妳哥哥嗎？ 潔米：不，他不是。他是我的表哥馬克斯。" },
            { en: "Zac: Is Max a student?  Jamie: No, he isn't. He's a doctor. (課文原句)", zh: "柴克：馬克斯是學生嗎？ 潔米：不，他不是。他是一位醫生。" },
            { en: "Q: Is Sophie a nurse?  A: Yes, she is. (❌ 不可寫 Yes, she's.)", zh: "肯定簡答絕不可縮寫！" }
          ],
          tip: "段考秒殺：選項只要出現 `Yes, I'm.` / `Yes, he's.` / `Yes, she's.` / `Yes, they're.` 一律直接刪除！"
        },
        {
          id: "g7a_u1_g2",
          title: "2. 疑問詞 Who（誰）與名詞所有格 ('s)",
          formula: "Who is he/she/this/that? ｜ 單數名詞 + 's（如 Zac's sister）｜ 字尾 s 的複數名詞 + '（如 girls' school）",
          explanation: "Who 用來詢問人的姓名或關係。課文 Reading 更出現了段考必考片語 `We are a family of five.`（我們是五口之家）與 `My family is very dear to me.`！",
          examples: [
            { en: "Jamie: Look at that handsome boy. Who is he?  Yuki: That's Zac, our new classmate. (課文原句)", zh: "潔米：你看那位帥帥的男生。他是誰？ 由紀：他是柴克，我們的新同學。" },
            { en: "Yuki: She's Zac's sister, Sophie. She's a nurse. (課文原句)", zh: "由紀：她是柴克的姊姊蘇菲。她是一位護理師。" }
          ],
          tip: "課文 Reading 必考介系詞：「五口之家」是 `a family of five`（用 of）；「對我而言很親近/珍貴」是 `dear to me`（用 to）！"
        }
      ],
      dialogues: [
        {
          id: "g7a_u1_d1",
          title: "Unit 1 課文 Dialogue 原文：Who's That Handsome Boy? (Part 1 & Part 2)",
          context: "【Part 1: At school 在學校】Jamie 與 Yuki 看見新同學 Zac 與他的護理師姊姊 Sophie；【Part 2: In the classroom 在教室】Zac 詢問 Jamie 照片中的表哥 Max Banker。",
          lines: [
            { speaker: "Jamie", en: "Good morning, Yuki.", zh: "早安，由紀。" },
            { speaker: "Yuki", en: "Good morning, Jamie.", zh: "早安，潔米。" },
            { speaker: "Jamie", en: "Look at that handsome boy. Who is he?", zh: "你看那位帥帥的男生。他是誰？" },
            { speaker: "Yuki", en: "That's Zac, our new classmate.", zh: "他是柴克，我們的新同學。" },
            { speaker: "Jamie", en: "And the young woman?", zh: "那位年輕的女士呢？" },
            { speaker: "Yuki", en: "She's Zac's sister, Sophie. She's a nurse.", zh: "她是柴克的姊姊，蘇菲。她是一位護理師。" },
            { speaker: "Jamie", en: "She's very tall.", zh: "她真高。" },
            { speaker: "Yuki", en: "She's beautiful, too.", zh: "她也很漂亮。" },
            { speaker: "Zac", en: "(In the classroom) Hi, I'm Zac. Nice to meet you.", zh: "（在教室裡）嗨，我是柴克。很高興認識你們。" },
            { speaker: "Jamie & Yuki", en: "Nice to meet you, too.", zh: "我們也很高興認識你。" },
            { speaker: "Zac", en: "Who's this, Jamie? Is he your brother?", zh: "這一位是誰，潔米？他是妳的兄弟嗎？" },
            { speaker: "Jamie", en: "No, he isn't. He's my cousin, Max. Max Banker.", zh: "不，他不是。他是我的表哥，馬克斯。馬克斯‧班克。" },
            { speaker: "Zac", en: "Is Max a student?", zh: "馬克斯是學生嗎？" },
            { speaker: "Jamie", en: "No, he isn't. He's a doctor.", zh: "不，他不是。他是一位醫生。" }
          ]
        },
        {
          id: "g7a_u1_d2",
          title: "Unit 1 課文 Reading 原文：My Dear Family (我親愛的家庭)",
          context: "課本 Reading 完整原文：Jamie 介紹她們一家五口的職業與年齡。",
          lines: [
            { speaker: "Jamie", en: "Hi, I'm Jamie, and this is my dear family. We are a family of five.", zh: "嗨，我是潔米，而這是我親愛的家庭。我們是五個人組成的家庭。" },
            { speaker: "Jamie", en: "My mom is an office worker. She's thirty-five years old.", zh: "我媽媽是位上班族。她三十五歲。" },
            { speaker: "Jamie", en: "My dad is a teacher. He's thirty-five, too.", zh: "我爸爸是位老師。他也三十五歲。" },
            { speaker: "Jamie", en: "My sister is an elementary school student, and I'm a junior high school student. She's ten, and I'm thirteen.", zh: "我妹妹是位國小生，而我是國中生。她十歲，而我十三歲。" },
            { speaker: "Jamie", en: "And my baby brother, Dan, is one year old. My family is very dear to me.", zh: "而我的小弟弟，丹，一歲。我和我的家人很親近（我的家人對我而言非常珍貴）。" }
          ]
        }
      ],
      quizzes: [
        {
          id: "g7a_u1_q1",
          type: "choice",
          question: "【課文 Reading 真題】We are a family ______ five, and my family is very dear ______ me.",
          audioText: "We are a family of five, and my family is very dear to me.",
          options: ["of ; to", "for ; to", "of ; for", "in ; with"],
          answer: 0,
          explanation: "Unit 1 Reading 兩大必考介系詞：a family of five（五口之家，用 of）；be dear to me（對我而言很親近/珍貴，用 to）。"
        },
        {
          id: "g7a_u1_q2",
          type: "choice",
          question: "【課文 Dialogue 真題】A: Is Max a student?  B: No, ______. He's a ______.",
          audioText: "Is Max a student? No, he isn't. He's a doctor.",
          options: ["he isn't ; doctor", "he's not ; nurse", "he is ; doctor", "Max isn't ; teacher"],
          answer: 0,
          explanation: "根據課文 Dialogue Part 2，Max 不是學生，他是一位醫生 (doctor)。"
        },
        {
          id: "g7a_u1_q3",
          type: "unscramble",
          question: "請重組課文 Reading 原句：「我們是五個人組成的家庭。」",
          audioText: "We are a family of five.",
          words: ["We", "are", "a", "family", "of", "five."],
          answer: "We are a family of five.",
          explanation: "課文 Reading 第一段核心句：We are a family of five."
        }
      ]
    },

    // ========================================================================
    // Unit 2: What Are Those? / Where Are My Pencils? (完整 40 個課本單字與片語)
    // ========================================================================
    {
      id: "g7a_u2",
      code: "Unit 2",
      title: "What Are Those? / Where Are My Pencils?",
      subtitle: "完整收錄課本 40 個單字與片語 ‧ 課文原文：Dialogue (At Zac's house 紫色客廳與寵物鼠 Mickey) & Reading (The Keret House)",
      badgeColor: "#0284c7",
      vocab: [
        { id: "g7a_u2_v1", word: "house", reading: "/haʊs/", pos: "n.", meaning: "房子；住宅", example: "Zac, your house is beautiful.", exampleMeaning: "柴克，你的房子好美。（課文 Dialogue 原句）", note: "【課本單字 #31】複數：houses。" },
        { id: "g7a_u2_v2", word: "parents", reading: "/ˋpɛrənts/", pos: "n.", meaning: "父母親（雙親）", example: "Thanks. Come meet my parents.", exampleMeaning: "謝謝。來見我的父母。（課文 Dialogue 原句）", note: "【課本單字 #32】複數名詞，搭配 are / their。" },
        { id: "g7a_u2_v3", word: "wall", reading: "/wɔl/", pos: "n.", meaning: "牆壁", example: "Wow, the walls of your living room are purple.", exampleMeaning: "哇，你們客廳的牆面是紫色的。（課文 Dialogue 原句）", note: "【課本單字 #33】on the wall（在牆上）。" },
        { id: "g7a_u2_v4", word: "living room", reading: "/ˋlɪvɪŋ rum/", pos: "n.", meaning: "客廳", example: "The walls of your living room are purple.", exampleMeaning: "你們客廳的牆面是紫色的。", note: "【課本單字 #34】in the living room。" },
        { id: "g7a_u2_v5", word: "purple", reading: "/ˋpɝp!/", pos: "adj. / n.", meaning: "紫色的；紫色", example: "Well, purple is my mom's favorite color.", exampleMeaning: "嗯，紫色是我媽媽最喜歡的顏色。（課文 Dialogue 原句）", note: "【課本單字 #35】既可當形容詞也可當名詞。" },
        { id: "g7a_u2_v6", word: "special", reading: "/ˋspɛʃəl/", pos: "adj.", meaning: "特別的", example: "That's very special.", exampleMeaning: "那真的很特別。（課文 Dialogue 原句）", note: "【課本單字 #36】ci 發 /ʃ/。" },
        { id: "g7a_u2_v7", word: "favorite", reading: "/ˋfevərɪt/", pos: "adj. / n.", meaning: "最喜愛的（人事物）", example: "It's gray—my dad's favorite color.", exampleMeaning: "它是灰色的——我爸爸最喜歡的顏色。（課文 Dialogue 原句）", note: "【課本單字 #37】前接所有格，不加 the。" },
        { id: "g7a_u2_v8", word: "color", reading: "/ˋkʌlɚ/", pos: "n.", meaning: "顏色", example: "What is your favorite color?", exampleMeaning: "你最喜歡的顏色是什麼？", note: "【課本單字 #38】What color...?（什麼顏色）。" },
        { id: "g7a_u2_v9", word: "kitchen", reading: "/ˋkɪtʃɪn/", pos: "n.", meaning: "廚房", example: "Are the kitchen and their bedroom purple, too?", exampleMeaning: "廚房跟他們的臥室也是紫色的嗎？（課文 Dialogue 原句）", note: "【課本單字 #39】in the kitchen。" },
        { id: "g7a_u2_v10", word: "bedroom", reading: "/ˋbɛd͵rum/", pos: "n.", meaning: "臥室；房間", example: "The bedroom is, but the kitchen isn't.", exampleMeaning: "臥室是（紫色的），但廚房不是。（課文 Dialogue 原句）", note: "【課本單字 #40】bed + room。" },
        { id: "g7a_u2_v11", word: "but", reading: "/bʌt/", pos: "conj.", meaning: "但是", example: "The Keret House is not big, but it is enough for one person.", exampleMeaning: "凱雷特之家不大，但已足夠讓一個人居住。（課文 Reading 原句）", note: "【課本單字 #41】連接語意轉折的兩個子句。" },
        { id: "g7a_u2_v12", word: "gray", reading: "/gre/", pos: "adj. / n.", meaning: "灰色的；灰色", example: "It's gray—my dad's favorite color.", exampleMeaning: "它是灰色的——我爸爸最喜歡的顏色。", note: "【課本單字 #42】亦拼作 grey。" },
        { id: "g7a_u2_v13", word: "brown", reading: "/braʊn/", pos: "adj. / n.", meaning: "棕色的；咖啡色的", example: "What are those in the brown box?", exampleMeaning: "那些在棕色盒子裡的是什麼？（課文 Dialogue 原句）", note: "【課本單字 #43】顏色形容詞。" },
        { id: "g7a_u2_v14", word: "cookie", reading: "/ˋkʊkɪ/", pos: "n.", meaning: "餅乾", example: "They're cookies for my mice, Mickey, Minnie, and Molly.", exampleMeaning: "那些是要給我的老鼠米奇、米妮和莫莉的餅乾。（課文 Dialogue 原句）", note: "【課文核心字 #44】可數名詞，複數為 cookies。" },
        { id: "g7a_u2_v15", word: "mouse", reading: "/maʊs/", pos: "n.", meaning: "老鼠（⚠️ 不規則複數：mice /maɪs/）", example: "They're cookies for my mice, Mickey, Minnie, and Molly.", exampleMeaning: "那些是要給我的老鼠米奇、米妮和莫莉的餅乾。", note: "【課文核心字 #45】🔥 段考必考不規則複數：one mouse → three mice！" },
        { id: "g7a_u2_v16", word: "maybe", reading: "/ˋmebɪ/", pos: "adv.", meaning: "可能；也許", example: "Maybe he's under your bed.", exampleMeaning: "他可能在你的床下。（課文 Dialogue 原句）", note: "【課本單字 #46】副詞，常放句首。" },
        { id: "g7a_u2_v17", word: "behind", reading: "/bɪˋhaɪnd/", pos: "prep.", meaning: "在…後面", example: "Maybe he's behind your book bag.", exampleMeaning: "他可能在你的書包後面。（課文 Dialogue 原句）", note: "【課本單字 #47】相反詞：in front of。" },
        { id: "g7a_u2_v18", word: "book bag", reading: "/bʊk bæg/", pos: "n.", meaning: "書包（= schoolbag）", example: "Maybe Mickey is behind your book bag.", exampleMeaning: "米奇可能在你的書包後面。", note: "【課文核心字 #48】Dialogue Part 2 單字。" },
        { id: "g7a_u2_v19", word: "hungry", reading: "/ˋhʌŋgrɪ/", pos: "adj.", meaning: "飢餓的", example: "He's hungry, haha.", exampleMeaning: "他餓了，哈哈。（課文 Dialogue 原句）", note: "【課本單字 #49】相反詞：full。" },
        { id: "g7a_u2_v20", word: "bathroom", reading: "/ˋbæθ͵rum/", pos: "n.", meaning: "浴室；廁所", example: "Inside the house, the bathroom, the kitchen, and the dining room are right next to each other.", exampleMeaning: "房子裡，廁所、廚房和飯廳緊鄰彼此。（課文 Reading 原句）", note: "【課本單字 #50】bath + room。" },
        { id: "g7a_u2_v21", word: "dining room", reading: "/ˋdaɪnɪŋ rum/", pos: "n.", meaning: "飯廳", example: "The kitchen and the dining room are right next to each other.", exampleMeaning: "廚房和飯廳緊鄰著彼此。", note: "【課本單字 #51】注意 dining 只有一個 n。" },
        { id: "g7a_u2_v22", word: "table", reading: "/ˋteb!/", pos: "n.", meaning: "桌子；餐桌", example: "The cookies are on the dining table.", exampleMeaning: "餅乾在餐桌上。", note: "【課本單字 #52】on the table。" },
        { id: "g7a_u2_v23", word: "sofa", reading: "/ˋsofə/", pos: "n.", meaning: "沙發", example: "Hey, look. He's next to the sofa.", exampleMeaning: "嘿，你看。他在沙發旁邊。（課文 Dialogue 原句）", note: "【課本單字 #53】next to the sofa。" },
        { id: "g7a_u2_v24", word: "marker", reading: "/ˋmɑrkɚ/", pos: "n.", meaning: "記號筆；彩色筆", example: "Are these your markers?", exampleMeaning: "這些是你的彩色筆嗎？", note: "【課本單字 #54】Word Bank 文具字彙。" },
        { id: "g7a_u2_v25", word: "notebook", reading: "/ˋnot͵bʊk/", pos: "n.", meaning: "筆記本", example: "Where are my notebooks?", exampleMeaning: "我的筆記本在哪裡？", note: "【課本單字 #55】Word Bank 文具字彙。" },
        { id: "g7a_u2_v26", word: "pencil case", reading: "/ˋpɛns! kes/", pos: "n.", meaning: "鉛筆盒（= pencil box）", example: "My pencils are in the pencil case.", exampleMeaning: "我的鉛筆在鉛筆盒裡。", note: "【課本單字 #56】Word Bank 文具字彙。" },
        { id: "g7a_u2_v27", word: "near", reading: "/nɪr/", pos: "prep.", meaning: "在…附近", example: "Is the park near your house?", exampleMeaning: "公園在你家附近嗎？", note: "【課本單字 #57】方位介系詞。" },
        { id: "g7a_u2_v28", word: "between", reading: "/bɪˋtwin/", pos: "prep.", meaning: "在…（兩者）之間", example: "It is in a crack between two houses.", exampleMeaning: "它位在兩棟房子間的縫隙中。（課文 Reading 原句）", note: "【課本單字 #58】between two houses / between A and B。" },
        { id: "g7a_u2_v29", word: "in front of", reading: "/ɪn frʌnt ʌv/", pos: "phr.", meaning: "在…前面", example: "The brown box is in front of the sofa.", exampleMeaning: "棕色盒子在沙發前面。", note: "【課本片語 #59】相反詞：behind。" },
        { id: "g7a_u2_v30", word: "right", reading: "/raɪt/", pos: "adv. / adj.", meaning: "就、正好 (adv.)；對的、右邊的 (adj.)", example: "The bathroom, the kitchen, and the dining room are right next to each other.", exampleMeaning: "廁所、廚房和飯廳正好緊鄰彼此。（課文 Reading 原句）", note: "【課本單字 #60】🔥 right next to（正好緊鄰著…）！" },
        { id: "g7a_u2_v31", word: "each other", reading: "/itʃ ˋʌðɚ/", pos: "pron.", meaning: "彼此；互相", example: "The three rooms are right next to each other.", exampleMeaning: "這三間房間正好彼此相連。", note: "【課本片語 #61】Unit 2 & Unit 6 皆出現的高頻片語。" },
        { id: "g7a_u2_v32", word: "above", reading: "/əˋbʌv/", pos: "prep.", meaning: "在…上方", example: "The bedroom is above those three rooms.", exampleMeaning: "臥室在那三間房間上方。（課文 Reading 原句）", note: "【課本單字 #62】相反概念：below / under。" },
        { id: "g7a_u2_v33", word: "person", reading: "/ˋpɝsn/", pos: "n.", meaning: "人（複數：people / persons）", example: "The Keret House is not big, but it is enough for one person.", exampleMeaning: "凱雷特之家不大，但已足夠讓一個人居住。（課文 Reading 原句）", note: "【課本單字 #63】for one person（供一人使用）。" },
        { id: "g7a_u2_v34", word: "Poland", reading: "/ˋpolənd/", pos: "n.", meaning: "【認識字彙】波蘭", example: "The Keret House is a small house in Poland.", exampleMeaning: "凱雷特之家是位在波蘭的一間小房子。（課文 Reading 原句）", note: "【認識字彙 #64】國家名，字首大寫。" },
        { id: "g7a_u2_v35", word: "thin", reading: "/θɪn/", pos: "adj.", meaning: "細長的；薄的；瘦的", example: "The house is long and thin.", exampleMeaning: "整棟房子十分狹長。（課文 Reading 原句）", note: "【課文核心字 #65】long and thin（狹長的）。" },
        { id: "g7a_u2_v36", word: "crack", reading: "/kræk/", pos: "n.", meaning: "【認識字彙】縫隙；裂痕", example: "It is in a crack between two houses.", exampleMeaning: "它位在兩棟房子間的縫隙中。（課文 Reading 原句）", note: "【認識字彙 #66】Unit 2 & Unit 3 Reading 皆有出現！" },
        { id: "g7a_u2_v37", word: "inside", reading: "/ɪnˋsaɪd/", pos: "prep. / adv.", meaning: "在…裡面；在室內", example: "Inside the house, the three rooms are right next to each other.", exampleMeaning: "在房子裡面，這三間房間緊鄰彼此。（課文 Reading 原句）", note: "【課文核心字 #67】Inside the house。" },
        { id: "g7a_u2_v38", word: "enough", reading: "/ɪˋnʌf/", pos: "adj. / adv.", meaning: "足夠的", example: "It is enough for one person.", exampleMeaning: "它已足夠讓一個人居住。（課文 Reading 原句）", note: "【課文核心字 #68】gh 發 /f/ 的音！" },
        { id: "g7a_u2_v39", word: "these / those", reading: "/ðiz/ /ðoz/", pos: "pron. / adj.", meaning: "這些（this 的複數）／ 那些（that 的複數）", example: "What are those in the brown box?", exampleMeaning: "那些在棕色盒子裡的是什麼？", note: "【文法核心字 #69】答句用 They are..." },
        { id: "g7a_u2_v40", word: "under / next to", reading: "/ˋʌndɚ/ /nɛkst tu/", pos: "prep.", meaning: "在…下面 ／ 在…旁邊（緊鄰）", example: "Maybe he's under your bed. Hey, look. He's next to the sofa.", exampleMeaning: "他可能在你的床下。嘿，你看。他在沙發旁邊。", note: "【文法核心字 #70】八大方位介系詞必背。" }
      ],
      grammar: [
        {
          id: "g7a_u2_g1",
          title: "1. 指示代名詞 (this / that / these / those) 與名詞單複數變化",
          formula: "What is this/that? → It is... ｜ What are these/those? → They are...",
          explanation: "Unit 2 課文透過「棕色盒子裡的餅乾與三隻寵物鼠 Mickey, Minnie, Molly」帶出複數問答與不規則複數名詞 `mouse → mice`！",
          examples: [
            { en: "Jamie: What are those in the brown box?\nZac: They're cookies for my mice, Mickey, Minnie, and Molly. (課文原句)", zh: "問句用 those，答句必用 They're (They are)；mouse（一隻老鼠）的複數是 mice！" },
            { en: "必背不規則複數總整理：man → men, woman → women, child → children, person → people, mouse → mice, foot → feet, tooth → teeth", zh: "規則複數：box → boxes, watch → watches, brush → brushes, baby → babies, housewife → housewives。" }
          ],
          tip: "段考秒殺：看到 `three ______` 選項有 `mouses` 與 `mice`，必選不規則複數 `mice`！"
        },
        {
          id: "g7a_u2_g2",
          title: "2. 疑問詞 Where 與課文空間介系詞 (in / on / under / behind / next to / between / above)",
          formula: "Where + is/are + 主詞? → 主詞 + is/are + 方位介系詞 + 地點.",
          explanation: "課文 Dialogue（找寵物鼠 Mickey）與 Reading（波蘭最窄奇屋 The Keret House）完整示範了所有空間介系詞：",
          examples: [
            { en: "Maybe he's under your bed. / Maybe he's behind your book bag. / He's next to the sofa. (課文 Dialogue 原句)", zh: "under（在…正下方）、behind（在…後面）、next to（在…旁邊）。" },
            { en: "It is in a crack between two houses. / The three rooms are right next to each other. / The bedroom is above those three rooms. (課文 Reading 原句)", zh: "in a crack（在縫隙裡）、between two houses（在兩棟房子之間）、right next to each other（正好緊鄰彼此）、above（在…上方）。" }
          ],
          tip: "注意 `right next to` 的 `right` 是副詞「正好、就」，用來強調距離非常貼近！"
        }
      ],
      dialogues: [
        {
          id: "g7a_u2_d1",
          title: "Unit 2 課文 Dialogue 原文：What Are Those? (在柴克家客廳與臥室)",
          context: "【Part 1: At Zac's house】Jamie 參觀 Zac 家紫色的客廳牆面；【Part 2: In Zac's bedroom】Zac 拿棕色盒子裡的餅乾餵三隻寵物鼠 Mickey, Minnie, Molly，大家一起找不見的 Mickey。",
          lines: [
            { speaker: "Jamie", en: "Zac, your house is beautiful.", zh: "柴克，你的房子好美。" },
            { speaker: "Zac", en: "Thanks. Come meet my parents.", zh: "謝謝。來見我的父母。" },
            { speaker: "Jamie", en: "OK.", zh: "好。" },
            { speaker: "Zac", en: "Mom and Dad, this is Jamie.", zh: "爸、媽，這是潔米。" },
            { speaker: "Jamie", en: "Nice to meet you, Mr. and Mrs. Hugo.", zh: "很高興認識你們，雨果先生跟雨果夫人。" },
            { speaker: "Zac's dad", en: "Nice to meet you, too.", zh: "也很高興認識妳。" },
            { speaker: "Jamie", en: "Wow, the walls of your living room are purple. That's very special.", zh: "哇，你們客廳的牆面是紫色的。那真的很特別。" },
            { speaker: "Zac", en: "Well, purple is my mom's favorite color.", zh: "嗯，紫色是我媽媽最喜歡的顏色。" },
            { speaker: "Jamie", en: "Are the kitchen and their bedroom purple, too?", zh: "廚房跟他們的臥室也是紫色的嗎？" },
            { speaker: "Zac", en: "The bedroom is, but the kitchen isn't. It's gray—my dad's favorite color.", zh: "臥室是，但廚房不是。它是灰色的——我爸爸最喜歡的顏色。" },
            { speaker: "Jamie", en: "I see.", zh: "原來如此。" },
            { speaker: "Jamie", en: "(In Zac's bedroom) What are those in the brown box?", zh: "（在柴克的臥室裡）那些在棕色盒子裡的是什麼？" },
            { speaker: "Zac", en: "They're cookies for my mice, Mickey, Minnie, and Molly.", zh: "那些是要給我的老鼠米奇、米妮和莫莉的餅乾。" },
            { speaker: "Jamie", en: "Where are they?", zh: "牠們在哪裡？" },
            { speaker: "Zac", en: "They're in their house. Oh, no. Where's Mickey?", zh: "牠們在牠們的房子裡。喔，不。米奇在哪裡？" },
            { speaker: "Jamie", en: "Maybe he's under your bed.", zh: "他可能在你的床下。" },
            { speaker: "Zac", en: "No, he's not.", zh: "不，他不在那。" },
            { speaker: "Jamie", en: "Maybe he's behind your book bag.", zh: "他可能在你的書包後面。" },
            { speaker: "Zac", en: "Hey, look. He's next to the sofa.", zh: "嘿，妳看。他在沙發旁邊。" },
            { speaker: "Jamie", en: "He's hungry, haha.", zh: "他餓了，哈哈。" },
            { speaker: "Zac", en: "I think so, too.", zh: "我也這麼覺得。" }
          ]
        },
        {
          id: "g7a_u2_d2",
          title: "Unit 2 課文 Reading 原文：The Keret House (波蘭凱雷特之家)",
          context: "課本 Reading 完整原文：介紹波蘭夾在兩棟房子縫隙中的狹長奇屋 The Keret House。",
          lines: [
            { speaker: "Reading", en: "The Keret House is a small house in Poland. The house is long and thin.", zh: "凱雷特之家是位在波蘭的一間小房子。整棟房子十分狹長。" },
            { speaker: "Reading", en: "It is in a crack between two houses.", zh: "它位在兩棟房子間的縫隙中。" },
            { speaker: "Reading", en: "Inside the house, the bathroom, the kitchen, and the dining room are right next to each other.", zh: "房子裡，廁所、廚房和飯廳緊鄰彼此。" },
            { speaker: "Reading", en: "The bedroom is above those three rooms.", zh: "臥室在那三間房間上方。" },
            { speaker: "Reading", en: "The Keret House is not big, but it is enough for one person.", zh: "凱雷特之家不大，但已足夠讓一個人居住。" }
          ]
        }
      ],
      quizzes: [
        {
          id: "g7a_u2_q1",
          type: "choice",
          question: "【課文 Dialogue 真題】A: What are those in the brown box?  B: They're ______ for my ______, Mickey, Minnie, and Molly.",
          audioText: "What are those in the brown box? They're cookies for my mice, Mickey, Minnie, and Molly.",
          options: ["cookies ; mice", "cookie ; mouses", "cookies ; mouse", "cookies ; mouses"],
          answer: 0,
          explanation: "They're 後接複數 cookies；三隻老鼠 Mickey, Minnie, and Molly 為 mouse 的不規則複數 mice！"
        },
        {
          id: "g7a_u2_q2",
          type: "choice",
          question: "【課文 Reading 真題】Inside the Keret House, the bathroom, the kitchen, and the dining room are ______ next to ______.",
          audioText: "Inside the Keret House, the bathroom, the kitchen, and the dining room are right next to each other.",
          options: ["right ; each other", "very ; each other", "right ; one person", "above ; between"],
          answer: 0,
          explanation: "課文 Reading 原句：are right next to each other（正好緊鄰著彼此）。"
        },
        {
          id: "g7a_u2_q3",
          type: "unscramble",
          question: "請重組課文 Reading 原句：「臥室在那三間房間上方。」",
          audioText: "The bedroom is above those three rooms.",
          words: ["The", "bedroom", "is", "above", "those", "three", "rooms."],
          answer: "The bedroom is above those three rooms.",
          explanation: "主詞 The bedroom + is + 介系詞 above（在…上方）+ those three rooms."
        }
      ]
    },

    // ========================================================================
    // Review 1: 第一次段考總複習 (Starter ~ Unit 2)
    // ========================================================================
    {
      id: "g7a_r1",
      code: "Review 1",
      title: "Review 1：第一次段考總複習 (Starter ~ U2)",
      subtitle: "第一次段考高頻片語、不規則複數名詞與句型轉換總整理",
      badgeColor: "#d97706",
      vocab: [
        { id: "g7a_r1_v1", word: "a family of five", reading: "/ə ˋfæməlɪ ʌv faɪv/", pos: "phr.", meaning: "五口之家", example: "We are a family of five.", exampleMeaning: "我們是一個五口之家。", note: "Unit 1 Reading 必考片語。" },
        { id: "g7a_r1_v2", word: "be dear to...", reading: "/bi dɪr tu/", pos: "phr.", meaning: "對…而言很親近／珍貴", example: "My family is very dear to me.", exampleMeaning: "我和家人很親近（家人對我而言非常珍貴）。", note: "介系詞用 to。" },
        { id: "g7a_r1_v3", word: "right next to", reading: "/raɪt nɛkst tu/", pos: "phr.", meaning: "正好緊鄰在…旁邊", example: "The three rooms are right next to each other.", exampleMeaning: "這三間房間正好緊鄰彼此。", note: "Unit 2 Reading 必考片語。" },
        { id: "g7a_r1_v4", word: "enough for...", reading: "/ɪˋnʌf fɔr/", pos: "phr.", meaning: "對…而言足夠的", example: "The small house is enough for one person.", exampleMeaning: "這間小房子對一個人而言已經足夠了。", note: "介系詞用 for。" },
        { id: "g7a_r1_v5", word: "I think so, too.", reading: "/aɪ θɪŋk so tu/", pos: "phr.", meaning: "我也這麼認為。", example: "A: He's hungry, haha.  B: I think so, too.", exampleMeaning: "A：他餓了，哈哈。 B：我也這麼覺得。", note: "Unit 2 Dialogue 結尾句。" },
        { id: "g7a_r1_v6", word: "woman → women", reading: "/ˋwʊmən/ → /ˋwɪmɪn/", pos: "n.", meaning: "女人（單數 → 複數）", example: "Those young women are nurses.", exampleMeaning: "那些年輕女士是護理師。", note: "不規則複數 #1。" },
        { id: "g7a_r1_v7", word: "mouse → mice", reading: "/maʊs/ → /maɪs/", pos: "n.", meaning: "老鼠（單數 → 複數）", example: "Mickey, Minnie, and Molly are Zac's mice.", exampleMeaning: "米奇、米妮和莫莉是柴克的老鼠們。", note: "不規則複數 #2。" },
        { id: "g7a_r1_v8", word: "person → people", reading: "/ˋpɝsn/ → /ˋpip!/", pos: "n.", meaning: "人（單數 → 複數）", example: "One person is in the room, and five people are outside.", exampleMeaning: "一個人在房間裡，而五個人在外面。", note: "不規則複數 #3。" },
        { id: "g7a_r1_v9", word: "child → children", reading: "/tʃaɪld/ → /ˋtʃɪldrən/", pos: "n.", meaning: "小孩（單數 → 複數）", example: "Mr. and Mrs. Banker have three children.", exampleMeaning: "班克夫婦有三個孩子。", note: "不規則複數 #4。" },
        { id: "g7a_r1_v10", word: "watch → watches", reading: "/wɑtʃ/ → /ˋwɑtʃɪz/", pos: "n.", meaning: "手錶（字尾 ch 加 es）", example: "Are these watches your dad's?", exampleMeaning: "這些手錶是你爸爸的嗎？", note: "s/x/z/ch/sh 字尾加 es。" },
        { id: "g7a_r1_v11", word: "box → boxes", reading: "/bɑks/ → /ˋbɑksɪz/", pos: "n.", meaning: "盒子（字尾 x 加 es）", example: "What are those in the brown boxes?", exampleMeaning: "在那些棕色盒子裡的是什麼？", note: "字尾 x 加 es。" },
        { id: "g7a_r1_v12", word: "housewife → housewives", reading: "/ˋhaʊs͵waɪf/ → /ˋhaʊs͵waɪvz/", pos: "n.", meaning: "家庭主婦（去 fe 加 ves）", example: "Their mothers are housewives.", exampleMeaning: "他們的媽媽是家庭主婦。", note: "字尾 f/fe 去 f/fe 加 ves。" }
      ],
      grammar: [
        {
          id: "g7a_r1_g1",
          title: "【第一次段考必考】單複數整句轉換 & 核心主詞判斷",
          formula: "The walls (複數主詞) of your living room are purple. ｜ This is a mouse. → These are mice.",
          explanation: "第一次段考最常考：(1) `A of B` 結構的 Be 動詞要看 `A`（如 `The walls of your living room are...` 看 walls 用 are）；(2) 不規則複數名詞的所有格（如 `women's`, `children's`, `mice's` 直接加 `'s`）！",
          examples: [
            { en: "The walls of the house are gray. vs. The color of the walls is gray.", zh: "看 of 前面的核心名詞決定 is 或 are！" }
          ],
          tip: "複數名詞若字尾不是 s（如 women, children, people, men, mice），變所有格時一樣是加 `'s`（如 `children's books`）！"
        }
      ],
      dialogues: [
        {
          id: "g7a_r1_d1",
          title: "Review 1 第一次段考綜合對話複習",
          context: "整合 Unit 1 與 Unit 2 課文角色（Jamie, Yuki, Zac, Sophie, Max, Mickey）。",
          lines: [
            { speaker: "Yuki", en: "Hi, Jamie! Where are you and Zac?", zh: "嗨，潔米！妳和柴克在哪裡？" },
            { speaker: "Jamie", en: "We are in Zac's living room! The walls here are purple—Mrs. Hugo's favorite color!", zh: "我們在柴克家的客廳！這裡的牆壁是紫色的——雨果太太最喜愛的顏色！" },
            { speaker: "Yuki", en: "Is Zac's sister Sophie at home, too?", zh: "柴克的姊姊蘇菲也在家嗎？" },
            { speaker: "Zac", en: "No, she isn't. She is a nurse, and she is at the hospital now. Come play with my three mice, Mickey, Minnie, and Molly!", zh: "不，她不在。她是一位護理師，現在在醫院。過來跟我的三隻老鼠米奇、米妮和莫莉玩吧！" }
          ]
        }
      ],
      quizzes: [
        {
          id: "g7a_r1_q1",
          type: "choice",
          question: "【段考真題】Those cookies in the brown box ______ for Zac's three ______.",
          audioText: "Those cookies in the brown box are for Zac's three mice.",
          options: ["are ; mice", "is ; mice", "are ; mouses", "is ; mouse"],
          answer: 0,
          explanation: "主詞是複數 Those cookies 故用 are；three 後接 mouse 的不規則複數 mice。"
        },
        {
          id: "g7a_r1_q2",
          type: "choice",
          question: "【段考真題】The Keret House ______ not big, ______ it is enough ______ one person.",
          audioText: "The Keret House is not big, but it is enough for one person.",
          options: ["is ; but ; for", "are ; and ; to", "is ; and ; of", "isn't ; or ; for"],
          answer: 0,
          explanation: "Unit 2 Reading 原句：The Keret House is not big, but it is enough for one person."
        }
      ]
    },

    // ========================================================================
    // Unit 3: Open the Magic Door (完整 38 個課本單字與片語)
    // ========================================================================
    {
      id: "g7a_u3",
      code: "Unit 3",
      title: "Open the Magic Door",
      subtitle: "完整收錄課本 38 個單字與片語 ‧ 課文原文：Dialogue (Open the Magic Door 魔法門歷險) & Reading (Lab Rules 實驗室守則)",
      badgeColor: "#ea580c",
      vocab: [
        { id: "g7a_u3_v1", word: "guy", reading: "/gaɪ/", pos: "n.", meaning: "人；傢伙（複數 guys：各位、大家）", example: "Guys, look at this. It's a magic door.", exampleMeaning: "各位，來看看這個。它是個魔法門。（課文 Dialogue 原句）", note: "【課本單字 #61】稱呼一群朋友常用 guys。" },
        { id: "g7a_u3_v2", word: "with", reading: "/wɪð/", pos: "prep.", meaning: "用（工具）；和…一起", example: "With this door, we can go to many places.", exampleMeaning: "用這扇門，我們可以去很多地方。（課文 Dialogue 原句）", note: "【課本單字 #62】介系詞後接代名詞受格 (with me / with us)。" },
        { id: "g7a_u3_v3", word: "can", reading: "/kæn/", pos: "aux.", meaning: "可以；能夠；會（助動詞）", example: "Can we use it? Sure. Let's go!", exampleMeaning: "我們可以使用它嗎？當然。我們走吧！（課文 Dialogue 原句）", note: "【課本單字 #63】後接原形動詞；否定為 can't / cannot。" },
        { id: "g7a_u3_v4", word: "use", reading: "/juz/", pos: "v.", meaning: "使用", example: "Can we use the magic door?", exampleMeaning: "我們可以使用這扇魔法門嗎？", note: "【課本單字 #64】去 e 加 ing → using。" },
        { id: "g7a_u3_v5", word: "sure", reading: "/ʃʊr/", pos: "adj. / adv.", meaning: "確定的；當然", example: "Are these rocks? I'm not sure.", exampleMeaning: "這些是石頭嗎？我不確定。（課文 Dialogue 原句）", note: "【課本單字 #65】I'm not sure.（我不確定）；Sure!（當然好！）。" },
        { id: "g7a_u3_v6", word: "now", reading: "/naʊ/", pos: "adv.", meaning: "現在", example: "Where are we now?", exampleMeaning: "我們現在在哪裡？（課文 Dialogue 原句）", note: "【課本單字 #66】時間副詞。" },
        { id: "g7a_u3_v7", word: "careful", reading: "/ˋkɛrfəl/", pos: "adj.", meaning: "小心的；仔細的", example: "Be careful, Yuki!", exampleMeaning: "由紀，小心！（課文 Dialogue 原句）", note: "【課本單字 #67】形容詞，祈使句必加 Be → Be careful!" },
        { id: "g7a_u3_v8", word: "hurry", reading: "/ˋhɝrɪ/", pos: "v.", meaning: "快點；趕快（Hurry!）", example: "Zac, open the magic door. Hurry!", exampleMeaning: "柴克，打開魔法門。快點！（課文 Dialogue 原句）", note: "【課本單字 #68】Hurry! = Hurry up!" },
        { id: "g7a_u3_v9", word: "place", reading: "/ples/", pos: "n.", meaning: "地方；場所", example: "With this door, we can go to many places.", exampleMeaning: "用這扇門，我們可以去很多地方。", note: "【課本單字 #69】many places（許多地方）。" },
        { id: "g7a_u3_v10", word: "wait", reading: "/wet/", pos: "v.", meaning: "等待；等等", example: "Wait! What's that? It's a man.", exampleMeaning: "等等！那是什麼？是一個人。（課文 Dialogue 原句）", note: "【課本單字 #70】wait for + 人（等待某人）。" },
        { id: "g7a_u3_v11", word: "man", reading: "/mæn/", pos: "n.", meaning: "男人；人（複數：men /mɛn/）", example: "Wait! What's that? It's a man.", exampleMeaning: "等等！那是什麼？是一個男人。", note: "【課本單字 #71】不規則複數：men。" },
        { id: "g7a_u3_v12", word: "sign", reading: "/saɪn/", pos: "n. / v.", meaning: "標誌；告示牌 (n.)；簽名 (v.)", example: "Look at the sign on the wall.", exampleMeaning: "看看牆上的標誌。", note: "【課本單字 #72】字母 g 不發音。" },
        { id: "g7a_u3_v13", word: "let's", reading: "/lɛts/", pos: "phr.", meaning: "讓我們一起…吧（= let us）", example: "Sure. Let's go!", exampleMeaning: "當然。我們走吧！（課文 Dialogue 原句）", note: "【課本片語 #73】Let's + 原形動詞；否定：Let's not + 原形動詞。" },
        { id: "g7a_u3_v14", word: "please", reading: "/pliz/", pos: "int. / v.", meaning: "請；拜託", example: "Zac, don't do that, please.", exampleMeaning: "柴克，拜託不要那麼做。（課文 Dialogue 原句）", note: "【課本單字 #74】放句尾時前面要加逗號 (, please)。" },
        { id: "g7a_u3_v15", word: "or", reading: "/ɔr/", pos: "conj.", meaning: "或者；（否定句中）也不", example: "Do not eat or drink in the lab. / Please... no mummies or dinosaurs this time.", exampleMeaning: "實驗室裡禁止飲食。／拜託…這次不要再有木乃伊或恐龍了。（課文原句）", note: "【課本單字 #75】🔥 否定句中連接兩者必須用 or！" },
        { id: "g7a_u3_v16", word: "time", reading: "/taɪm/", pos: "n.", meaning: "次（可數）；時間（不可數）", example: "Please... no mummies or dinosaurs this time. / Time for class.", exampleMeaning: "拜託…這次不要再有木乃伊或恐龍了。／上課時間到了。（課文 Dialogue 原句）", note: "【課本單字 #76】this time（這一次）；Time for class.（該上課了）。" },
        { id: "g7a_u3_v17", word: "wake up", reading: "/wek ʌp/", pos: "phr.", meaning: "醒來；叫醒…", example: "Cody Wei! Wake up! Time for class.", exampleMeaning: "魏寇弟！醒醒！上課了。（課文 Dialogue 結尾原句）", note: "【課本片語 #77】Unit 3 經典結尾片語。" },
        { id: "g7a_u3_v18", word: "class", reading: "/klæs/", pos: "n.", meaning: "課；班級", example: "Time for class. / Wash the test tubes after class.", exampleMeaning: "上課了。／下課後要清洗試管。（課文原句）", note: "【課本單字 #78】in class（上課中）、after class（下課後）。" },
        { id: "g7a_u3_v19", word: "quiet", reading: "/ˋkwaɪət/", pos: "adj.", meaning: "安靜的", example: "Please be quiet in the museum.", exampleMeaning: "在博物館裡請保持安靜。", note: "【課本單字 #79】Be quiet!（保持安靜！）。" },
        { id: "g7a_u3_v20", word: "turn off", reading: "/tɝn ɔf/", pos: "phr.", meaning: "關掉（電器、手機、水龍頭等）", example: "Please turn off your cellphone in class.", exampleMeaning: "上課時請關掉你的手機。", note: "【課本片語 #80】相反詞：turn on（打開電器）。" },
        { id: "g7a_u3_v21", word: "talk", reading: "/tɔk/", pos: "v.", meaning: "說話；談話", example: "Don't talk in class.", exampleMeaning: "上課不要說話。", note: "【課本單字 #81】l 不發音。" },
        { id: "g7a_u3_v22", word: "fight", reading: "/faɪt/", pos: "v.", meaning: "打架；吵架", example: "Don't fight with your classmates.", exampleMeaning: "不要和同學打架／吵架。", note: "【課本單字 #82】gh 不發音。" },
        { id: "g7a_u3_v23", word: "check", reading: "/tʃɛk/", pos: "v.", meaning: "檢查；核對", example: "Check the test tubes for cracks.", exampleMeaning: "檢查試管有無裂痕。（課文 Reading 原句）", note: "【課本單字 #83】check A for B（檢查 A 是否有 B）。" },
        { id: "g7a_u3_v24", word: "wash", reading: "/wɑʃ/", pos: "v.", meaning: "清洗；洗", example: "Wash the test tubes after class.", exampleMeaning: "下課後要清洗試管。（課文 Reading 原句）", note: "【課本單字 #84】Unit 3 Reading 實驗室守則。" },
        { id: "g7a_u3_v25", word: "after class", reading: "/ˋæftɚ klæs/", pos: "phr.", meaning: "下課後", example: "Wash the test tubes after class.", exampleMeaning: "下課後要清洗試管。", note: "【課本片語 #85】after school（放學後）。" },
        { id: "g7a_u3_v26", word: "follow", reading: "/ˋfɑlo/", pos: "v.", meaning: "遵守（規則）；跟隨", example: "Follow these rules and be safe.", exampleMeaning: "遵守這些規定，保持安全。（課文 Reading 結尾原句）", note: "【課本單字 #86】follow the rules（遵守規則）。" },
        { id: "g7a_u3_v27", word: "rule", reading: "/rul/", pos: "n.", meaning: "規則；規章", example: "Lab Rules: Follow these rules and be safe.", exampleMeaning: "實驗室守則：遵守這些規定，保持安全。", note: "【課本單字 #87】Unit 3 Reading 標題字。" },
        { id: "g7a_u3_v28", word: "magic / door", reading: "/ˋmædʒɪk/ /dɔr/", pos: "adj. / n.", meaning: "魔法的 ／ 門", example: "Open the magic door.", exampleMeaning: "打開魔法門。（課文標題）", note: "【課文核心字 #88】open the door ↔ close the door。" },
        { id: "g7a_u3_v29", word: "mummy", reading: "/ˋmʌmɪ/", pos: "n.", meaning: "【認識字彙】木乃伊（複數：mummies）", example: "Oh my! It's a mummy.", exampleMeaning: "天哪！它是個木乃伊。（課文 Dialogue 原句）", note: "【認識字彙 #89】子音 + y，複數去 y 加 ies → mummies。" },
        { id: "g7a_u3_v30", word: "museum", reading: "/mjuˋzɪəm/", pos: "n.", meaning: "博物館", example: "Oh, no! We're in a museum. People can see us.", exampleMeaning: "喔，不！我們在一間博物館裡。人們會看見我們。（課文 Dialogue 原句）", note: "【課文核心字 #90】in a museum。" },
        { id: "g7a_u3_v31", word: "park", reading: "/pɑrk/", pos: "n.", meaning: "公園", example: "Wow, this is a beautiful park.", exampleMeaning: "哇，這座公園真漂亮。（課文 Dialogue 原句）", note: "【課文核心字 #91】in the park。" },
        { id: "g7a_u3_v32", word: "rock", reading: "/rɑk/", pos: "n.", meaning: "石頭；岩石", example: "Are these rocks? Look! I can jump on these rocks.", exampleMeaning: "這些是石頭嗎？你們看！我可以在這些石頭上跳。（課文 Dialogue 原句）", note: "【課文核心字 #92】結果那些不是石頭，是恐龍的背！" },
        { id: "g7a_u3_v33", word: "jump / run", reading: "/dʒʌmp/ /rʌn/", pos: "v.", meaning: "跳躍 ／ 奔跑", example: "Do not run in the lab. / I can jump on these rocks.", exampleMeaning: "實驗室裡禁止奔跑。／我可以在這些石頭上跳。", note: "【課文核心字 #93】run 的 V-ing 要雙寫 n (running)。" },
        { id: "g7a_u3_v34", word: "dinosaur", reading: "/ˋdaɪnə͵sɔr/", pos: "n.", meaning: "【認識字彙】恐龍", example: "Look behind you, Zac. A dinosaur! Run!", exampleMeaning: "往你的後面看，柴克。一隻恐龍！快跑！（課文 Dialogue 原句）", note: "【認識字彙 #94】Dialogue 高潮單字。" },
        { id: "g7a_u3_v35", word: "lab", reading: "/læb/", pos: "n.", meaning: "【認識字彙】實驗室（= laboratory）", example: "Do not run in the lab. Do not eat or drink in the lab.", exampleMeaning: "實驗室裡禁止奔跑。實驗室裡禁止飲食。（課文 Reading 原句）", note: "【認識字彙 #95】Lab Rules（實驗室守則）。" },
        { id: "g7a_u3_v36", word: "test tube", reading: "/tɛst tjub/", pos: "n.", meaning: "【認識字彙】試管", example: "Check the test tubes for cracks. Wash the test tubes after class.", exampleMeaning: "檢查試管有無裂痕。下課後要清洗試管。（課文 Reading 原句）", note: "【認識字彙 #96】Unit 3 Reading 核心名詞。" },
        { id: "g7a_u3_v37", word: "carefully", reading: "/ˋkɛrfəlɪ/", pos: "adv.", meaning: "仔細地；小心地", example: "Listen to your teacher carefully.", exampleMeaning: "仔細聽老師說的話。（課文 Reading 第一條原句）", note: "【課文核心字 #97】careful (adj.) + -ly = carefully (adv. 修飾動詞 listen)。" },
        { id: "g7a_u3_v38", word: "safe", reading: "/sef/", pos: "adj.", meaning: "安全的", example: "Follow these rules and be safe.", exampleMeaning: "遵守這些規定，保持安全。（課文 Reading 原句）", note: "【課文核心字 #98】safe 是形容詞，祈使句前加原形動詞 be → be safe！" }
      ],
      grammar: [
        {
          id: "g7a_u3_g1",
          title: "1. 祈使句 (Imperatives) 肯定、否定與 Please / 人名稱呼語規則",
          formula: "肯定：原形V 開頭 (Open... / Be careful! / Be safe!) ｜ 否定：Don't (Do not) + 原形V...",
          explanation: "Unit 3 課文《Open the Magic Door》與《Lab Rules》充滿了標準祈使句。請特別注意課文原句的標點與連接詞：",
          examples: [
            { en: "Zac, open the magic door. / Be careful, Yuki. / Zac, don't do that, please. (課文 Dialogue 原句)", zh: "人名 (Zac / Yuki) 與祈使句之間必有「逗號」；please 放句尾時前面必有「逗號」！" },
            { en: "Do not run in the lab. / Do not eat or drink in the lab. / Follow these rules and be safe. (課文 Reading 原句)", zh: "正式告示牌常將 Don't 寫作完整 `Do not`；否定句中「禁止吃或喝」連接詞用 `or`；`be safe` 的 safe 是形容詞故加原形 `be`！" }
          ],
          tip: "課文 Reading 必考：`Follow these rules and ______ safe.` 空格要選原形 Be 動詞 `be`（不可選 are）！"
        },
        {
          id: "g7a_u3_g2",
          title: "2. 助動詞 can / can't 與「人稱代名詞受格」",
          formula: "主詞 + can/can't + 原形V ｜ 動詞或介系詞 + 受格 (me / you / him / her / it / us / them)",
          explanation: "課文原句 `People can see us.` 與 `Can we use it?` 展示了助動詞 can 與受格的用法：",
          examples: [
            { en: "With this door, we can go to many places. / Can we use it? / People can see us. (課文 Dialogue 原句)", zh: "use 後面接代替 the door 的受格 `it`；see 後面接 we 的受格 `us`！" },
            { en: "主格 → 所有格 → 受格對照：I-my-me, you-your-you, he-his-him, she-her-her, it-its-it, we-our-us, they-their-them", zh: "動詞與介系詞（如 look at, listen to, wait for, with）後面一律用「受格」！" }
          ],
          tip: "課文片語必背：`Listen to your teacher carefully.`（listen 後必加 `to`）vs. `Check the test tubes for cracks.`（check A `for` B 檢查試管是否有裂痕）！"
        }
      ],
      dialogues: [
        {
          id: "g7a_u3_d1",
          title: "Unit 3 課文 Dialogue 原文：Open the Magic Door (打開魔法門)",
          context: "課本 Dialogue 完整逐字原文：Cody 帶 Yuki、Zac、Jamie 打開魔法門，依序穿越到博物館（遇到木乃伊）、公園（踩在恐龍背上）與凱雷特之家，最後被 Yuki 叫醒！",
          lines: [
            { speaker: "Cody", en: "Guys, look at this. It's a magic door. With this door, we can go to many places.", zh: "各位，來看看這個。它是個魔法門。用這扇門，我們可以去很多地方。" },
            { speaker: "Yuki", en: "Can we use it?", zh: "我們可以使用這扇門嗎？" },
            { speaker: "Cody", en: "Sure. Let's go!", zh: "當然。現在就走吧！" },
            { speaker: "Zac", en: "What's this?", zh: "這是什麼？" },
            { speaker: "Jamie", en: "Oh my! It's a mummy.", zh: "天哪！它是個木乃伊。" },
            { speaker: "Yuki", en: "Ahh!", zh: "啊！" },
            { speaker: "Cody", en: "Be careful, Yuki.", zh: "由紀，小心。" },
            { speaker: "Yuki", en: "Oh, no! We're in a museum. People can see us.", zh: "喔，不！我們在一間博物館裡。人們會看見我們。" },
            { speaker: "Cody", en: "Zac, open the magic door. Hurry!", zh: "柴克，打開魔法門。快點！" },
            { speaker: "Jamie", en: "Wow, this is a beautiful park.", zh: "哇，這座公園真漂亮。" },
            { speaker: "Zac", en: "Are these rocks?", zh: "這些是石頭嗎？" },
            { speaker: "Yuki", en: "I'm not sure.", zh: "我不確定。" },
            { speaker: "Zac", en: "Look! I can jump on these rocks.", zh: "你們看！我可以在這些石頭上跳。" },
            { speaker: "Jamie", en: "Zac, don't do that, please.", zh: "柴克，拜託不要那麼做。" },
            { speaker: "Cody", en: "Wait! What's that?", zh: "等等！那是什麼？" },
            { speaker: "Yuki", en: "It's a man.", zh: "是一個人。" },
            { speaker: "Cody", en: "Look behind you, Zac.", zh: "往你的後面看，柴克。" },
            { speaker: "Zac", en: "A dinosaur!", zh: "一隻恐龍！" },
            { speaker: "Cody", en: "Run!", zh: "快跑！" },
            { speaker: "Zac", en: "Where are we now?", zh: "我們現在在哪裡？" },
            { speaker: "Yuki", en: "Please... no mummies or dinosaurs this time.", zh: "拜託……這次不要再有木乃伊或恐龍了。" },
            { speaker: "Zac", en: "Are we in the Keret House?", zh: "我們在凱雷特之家裡面嗎？" },
            { speaker: "Jamie", en: "I think so.", zh: "我想是的。" },
            { speaker: "Zac", en: "This house is really small, but it's very special.", zh: "這間房子真的很小，但是它非常特別。" },
            { speaker: "Cody", en: "The bed is nice. A nice bed.", zh: "這張床好舒服。一張好床。" },
            { speaker: "Yuki", en: "Cody Wei! Wake up! Time for class.", zh: "魏寇弟！醒醒！上課了。" }
          ]
        },
        {
          id: "g7a_u3_d2",
          title: "Unit 3 課文 Reading 原文：Lab Rules (實驗室守則)",
          context: "課本 Reading 完整逐字原文：實驗室的五項安全規定。",
          lines: [
            { speaker: "Rule 1", en: "1. Listen to your teacher carefully.", zh: "1. 仔細聽老師說的話。" },
            { speaker: "Rule 2", en: "2. Do not run in the lab.", zh: "2. 實驗室裡禁止奔跑。" },
            { speaker: "Rule 3", en: "3. Do not eat or drink in the lab.", zh: "3. 實驗室裡禁止飲食。" },
            { speaker: "Rule 4", en: "4. Check the test tubes for cracks.", zh: "4. 檢查試管有無裂痕。" },
            { speaker: "Rule 5", en: "5. Wash the test tubes after class.", zh: "5. 下課後要清洗試管。" },
            { speaker: "Conclusion", en: "Follow these rules and be safe.", zh: "遵守這些規定，保持安全。" }
          ]
        }
      ],
      quizzes: [
        {
          id: "g7a_u3_q1",
          type: "choice",
          question: "【課文 Reading 真題】Check the test tubes ______ cracks, and wash ______ after class.",
          audioText: "Check the test tubes for cracks, and wash them after class.",
          options: ["for ; them", "to ; it", "with ; they", "for ; their"],
          answer: 0,
          explanation: "課文 Reading 原句：Check the test tubes for cracks（檢查試管是否有裂痕，介系詞用 for）；代替複數 the test tubes 的受格為 them。"
        },
        {
          id: "g7a_u3_q2",
          type: "choice",
          question: "【課文 Reading 真題】______ these rules and ______ safe.",
          audioText: "Follow these rules and be safe.",
          options: ["Follow ; be", "Follows ; are", "To follow ; be", "Following ; is"],
          answer: 0,
          explanation: "and 連接兩個並列的肯定祈使句，皆用原形動詞開頭：Follow these rules and be safe."
        },
        {
          id: "g7a_u3_q3",
          type: "unscramble",
          question: "請重組課文 Reading 原句：「下課後要清洗試管。」",
          audioText: "Wash the test tubes after class.",
          words: ["Wash", "the", "test", "tubes", "after", "class."],
          answer: "Wash the test tubes after class.",
          explanation: "肯定祈使句：原形動詞 Wash + 受詞 the test tubes + 時間片語 after class."
        }
      ]
    }
  ]
};

// ============================================================================
// 續：翰林 i 英語（1上）Unit 4 ~ Review 3（100% 完整單字表與課文逐字原文）
// ============================================================================
window.GRADE_7A_HANLIN.units.push(
  // ==========================================================================
  // Unit 4: What Time Is the Concert? (完整 39 個課本單字與片語)
  // ==========================================================================
  {
    id: "g7a_u4",
    code: "Unit 4",
    title: "What Time Is the Concert?",
    subtitle: "完整收錄課本 39 個單字與片語 ‧ 課文原文：Dialogue (OBA 音樂影片與演唱會烏龍) & Reading (A Meet-and-Greet 見面會報導)",
    badgeColor: "#db2777",
    vocab: [
      { id: "g7a_u4_v1", word: "music video", reading: "/ˋmjuzɪk ˋvɪdɪo/", pos: "n.", meaning: "音樂影片（MV）", example: "What are you watching, Zac? OBA's music video.", exampleMeaning: "你在看什麼，柴克？OBA 的音樂影片。（課文 Dialogue 原句）", note: "【課本單字 #1】正式名稱為 music video。" },
      { id: "g7a_u4_v2", word: "band", reading: "/bænd/", pos: "n.", meaning: "樂團", example: "It's a K-pop boy band.", exampleMeaning: "它是一個韓國流行音樂的男孩樂團。（課文 Dialogue 原句）", note: "【課本單字 #2】boy band（男子樂團）。" },
      { id: "g7a_u4_v3", word: "all", reading: "/ɔl/", pos: "adj. / pron.", meaning: "所有的；全部的", example: "Wow! All five boys are very cute, and their music is great.", exampleMeaning: "哇！這五個男孩全都很可愛，而且他們的音樂很棒。（課文 Dialogue 原句）", note: "【課本單字 #3】all + 複數名詞。" },
      { id: "g7a_u4_v4", word: "cute", reading: "/kjut/", pos: "adj.", meaning: "可愛的", example: "All five boys are very cute.", exampleMeaning: "這五個男孩都非常可愛。", note: "【課本單字 #4】形容人或動物可愛。" },
      { id: "g7a_u4_v5", word: "great", reading: "/gret/", pos: "adj.", meaning: "棒的；很好的", example: "Their music is great.", exampleMeaning: "他們的音樂很棒。（課文 Dialogue 原句）", note: "【課本單字 #5】Great!（太棒了！）。" },
      { id: "g7a_u4_v6", word: "free", reading: "/fri/", pos: "adj.", meaning: "有空的；空閒的；免費的", example: "Are you free this weekend, Yuki? Yes, I am.", exampleMeaning: "由紀，妳這週末有空嗎？有的，我有空。（課文 Dialogue 原句）", note: "【課本單字 #6】相反詞：busy（忙碌的）。" },
      { id: "g7a_u4_v7", word: "weekend", reading: "/ˋwik͵ɛnd/", pos: "n.", meaning: "週末", example: "Are you free this weekend, Yuki?", exampleMeaning: "由紀，妳這週末有空嗎？", note: "【課本單字 #7】this weekend 前不加介系詞！" },
      { id: "g7a_u4_v8", word: "Saturday", reading: "/ˋsætɚde/", pos: "n.", meaning: "星期六", example: "Their concert is this Saturday. / Isn't the concert on Saturday?", exampleMeaning: "他們的演唱會在這週六。／演唱會不是在星期六嗎？（課文 Dialogue 原句）", note: "【課本單字 #8】特定星期前用介系詞 on。" },
      { id: "g7a_u4_v9", word: "together", reading: "/təˋgɛðɚ/", pos: "adv.", meaning: "一起", example: "Their concert is this Saturday. Let's go together.", exampleMeaning: "他們的演唱會在這週六。我們一起去吧。（課文 Dialogue 原句）", note: "【課本單字 #9】go together（一起去）。" },
      { id: "g7a_u4_v10", word: "ready", reading: "/ˋrɛdɪ/", pos: "adj.", meaning: "準備好的", example: "Hey! Are you two ready for OBA's concert?", exampleMeaning: "嘿！你們兩個準備好要去 OBA 的演唱會了嗎？（課文 Dialogue 原句）", note: "【課本單字 #10】🔥 be ready for + 名詞（為…做好準備）。" },
      { id: "g7a_u4_v11", word: "p.m.", reading: "/͵pi ˋɛm/", pos: "adv.", meaning: "下午；晚上（中午12點至午夜12點）", example: "What time is the concert? It's at 7 p.m.", exampleMeaning: "演唱會是幾點？在晚上七點。（課文 Dialogue 原句）", note: "【課本單字 #11】對應上午：a.m.。" },
      { id: "g7a_u4_v12", word: "o'clock", reading: "/əˋklɑk/", pos: "adv.", meaning: "…點鐘（限用於整點）", example: "What time is it now? It's six o'clock.", exampleMeaning: "現在幾點？六點鐘。（課文 Dialogue 原句）", note: "【課本單字 #12】不可與 a.m./p.m. 同時混用。" },
      { id: "g7a_u4_v13", word: "day", reading: "/de/", pos: "n.", meaning: "日；天", example: "Wait! What day is it today?", exampleMeaning: "等等！今天星期幾？（課文 Dialogue 原句）", note: "【課本單字 #13】What day...?（問星期幾）。" },
      { id: "g7a_u4_v14", word: "today", reading: "/təˋde/", pos: "adv. / n.", meaning: "今天", example: "What day is it today? It's Friday.", exampleMeaning: "今天星期幾？星期五。（課文 Dialogue 原句）", note: "【課本單字 #14】today 前不加 on/in。" },
      { id: "g7a_u4_v15", word: "Friday", reading: "/ˋfraɪde/", pos: "n.", meaning: "星期五", example: "It's Friday. Welcome to Music Party with Mimi.", exampleMeaning: "今天是星期五。歡迎收看「米米的音樂派對」。（課文 Reading 原句）", note: "【課本單字 #15】on Friday。" },
      { id: "g7a_u4_v16", word: "Sunday", reading: "/ˋsʌnde/", pos: "n.", meaning: "星期日", example: "Sunday is the first day of the week.", exampleMeaning: "星期日是一週的第一天。", note: "【課本單字 #16】on Sunday。" },
      { id: "g7a_u4_v17", word: "Monday", reading: "/ˋmʌnde/", pos: "n.", meaning: "星期一", example: "We go to school on Monday.", exampleMeaning: "我們在星期一去上學。", note: "【課本單字 #17】on Monday。" },
      { id: "g7a_u4_v18", word: "Tuesday", reading: "/ˋtjuzde/", pos: "n.", meaning: "星期二", example: "Is the English class on Tuesday?", exampleMeaning: "英文課是在星期二嗎？", note: "【課本單字 #18】on Tuesday。" },
      { id: "g7a_u4_v19", word: "Wednesday", reading: "/ˋwɛnzde/", pos: "n.", meaning: "星期三", example: "There is a basketball game on Wednesday.", exampleMeaning: "星期三有一場籃球賽。", note: "【課本單字 #19】d 不發音，拼作 Wed-nes-day。" },
      { id: "g7a_u4_v20", word: "Thursday", reading: "/ˋθɝzde/", pos: "n.", meaning: "星期四", example: "Are you free on Thursday evening?", exampleMeaning: "你星期四晚上有空嗎？", note: "【課本單字 #20】on Thursday。" },
      { id: "g7a_u4_v21", word: "week", reading: "/wik/", pos: "n.", meaning: "週；星期", example: "There are seven days in a week.", exampleMeaning: "一週有七天。", note: "【課本單字 #21】every week（每週）。" },
      { id: "g7a_u4_v22", word: "a.m.", reading: "/͵e ˋɛm/", pos: "adv.", meaning: "上午；凌晨（午夜12點至中午12點）", example: "The class starts at 8 a.m.", exampleMeaning: "這堂課在早上八點開始。", note: "【課本單字 #22】上午時段。" },
      { id: "g7a_u4_v23", word: "study", reading: "/ˋstʌdɪ/", pos: "v.", meaning: "讀書；研讀", example: "Cody is studying English in his bedroom.", exampleMeaning: "寇弟正在他的臥室裡讀英文。", note: "【課本單字 #23】現在分詞直接加 ing：studying。" },
      { id: "g7a_u4_v24", word: "English", reading: "/ˋɪŋglɪʃ/", pos: "n.", meaning: "英文；英語", example: "We are having an English class now.", exampleMeaning: "我們現在正在上英文課。", note: "【課本單字 #24】語言字首永遠大寫。" },
      { id: "g7a_u4_v25", word: "movie", reading: "/ˋmuvɪ/", pos: "n.", meaning: "電影", example: "What time is the movie tonight?", exampleMeaning: "今晚的電影是幾點？", note: "【課本單字 #25】watch a movie（看電影）。" },
      { id: "g7a_u4_v26", word: "party", reading: "/ˋpɑrtɪ/", pos: "n.", meaning: "派對；宴會", example: "Welcome to Music Party with Mimi.", exampleMeaning: "歡迎收看「米米的音樂派對」。（課文 Reading 原句）", note: "【課本單字 #26】複數去 y 加 ies：parties。" },
      { id: "g7a_u4_v27", word: "report", reading: "/rɪˋpɔrt/", pos: "v. / n.", meaning: "報導；報告", example: "I'm reporting from the meet-and-greet of the popular band. / That's it for today's report.", exampleMeaning: "我正在人氣樂團的見面會現場報導。／今天的報導就到這裡。（課文 Reading 原句）", note: "【課本單字 #27】既可當動詞也可當名詞。" },
      { id: "g7a_u4_v28", word: "popular", reading: "/ˋpɑpjəlɚ/", pos: "adj.", meaning: "受歡迎的；流行的", example: "I'm reporting from the meet-and-greet of the popular band.", exampleMeaning: "我正在這個人氣樂團的見面會現場報導。（課文 Reading 原句）", note: "【課本單字 #28】a popular band。" },
      { id: "g7a_u4_v29", word: "fan", reading: "/fæn/", pos: "n.", meaning: "…迷；粉絲；電扇", example: "Now the boys and their fans are on the stage.", exampleMeaning: "現在男孩們和他們的粉絲都在舞臺上。（課文 Reading 原句）", note: "【課本單字 #29】their fans（他們的粉絲們）。" },
      { id: "g7a_u4_v30", word: "everyone", reading: "/ˋɛvrɪ͵wʌn/", pos: "pron.", meaning: "每個人（⚠️ 永遠視為單數！）", example: "Everyone is having a good time.", exampleMeaning: "每個人都玩得很開心。（課文 Reading 原句）", note: "【課本單字 #30】🔥 必考：Everyone 後面動詞必用單數 is！" },
      { id: "g7a_u4_v31", word: "sign", reading: "/saɪn/", pos: "v. / n.", meaning: "簽名 (v.)；標誌 (n.)", example: "They're signing pictures for their fans, too.", exampleMeaning: "他們也正在為粉絲們在照片上簽名。（課文 Reading 原句）", note: "【課本單字 #31】sign pictures for + 人（為某人簽名照片）。" },
      { id: "g7a_u4_v32", word: "take a look", reading: "/tek ə lʊk/", pos: "phr.", meaning: "看一看", example: "Take a look at their video. / Let's go take a look.", exampleMeaning: "看看他們的影片。／我們一起去看看吧。（課文原句）", note: "【課本片語 #32】take a look (at...)。" },
      { id: "g7a_u4_v33", word: "take a walk", reading: "/tek ə wɔk/", pos: "phr.", meaning: "散步", example: "My parents are taking a walk in the park.", exampleMeaning: "我的父母正在公園裡散步。", note: "【課本片語 #33】Unit 4 & Unit 5 Reading 皆出現！" },
      { id: "g7a_u4_v34", word: "take a picture", reading: "/tek ə ˋpɪktʃɚ/", pos: "phr.", meaning: "拍照（= take pictures）", example: "The boys are taking pictures and shaking hands with their fans.", exampleMeaning: "男孩們正在和他們的粉絲拍照及握手。（課文 Reading 原句）", note: "【課本片語 #34】take 去 e 加 ing → taking。" },
      { id: "g7a_u4_v35", word: "shake hands", reading: "/ʃek hændz/", pos: "phr.", meaning: "握手", example: "The boys are taking pictures and shaking hands with their fans.", exampleMeaning: "男孩們正在和他們的粉絲拍照及握手。（課文 Reading 原句）", note: "【課本片語 #35】🔥 shake hands with + 人（hands 必加 s！）。" },
      { id: "g7a_u4_v36", word: "concert", reading: "/ˋkɑnsɝt/", pos: "n.", meaning: "演唱會；音樂會", example: "What time is the concert? It's at 7 p.m.", exampleMeaning: "演唱會是幾點？在晚上七點。（課文標題與原句）", note: "【課文核心字 #36】Unit 4 標題核心字。" },
      { id: "g7a_u4_v37", word: "K-pop", reading: "/ˋke͵pɑp/", pos: "n.", meaning: "【認識字彙】韓國流行音樂", example: "Who is OBA? It's a K-pop boy band.", exampleMeaning: "OBA 是誰？它是一個韓國流行音樂的男孩樂團。（課文 Dialogue 原句）", note: "【認識字彙 #37】Korean pop music。" },
      { id: "g7a_u4_v38", word: "meet-and-greet", reading: "/ˋmitᵊnˋgrit/", pos: "n.", meaning: "【認識字彙】粉絲見面會；歌友會", example: "I'm reporting from the meet-and-greet of the popular band.", exampleMeaning: "我正在人氣樂團的見面會現場報導。（課文 Reading 原句）", note: "【認識字彙 #38】Unit 4 Reading 標題字。" },
      { id: "g7a_u4_v39", word: "stage", reading: "/stedʒ/", pos: "n.", meaning: "【認識字彙】舞臺", example: "Now the boys and their fans are on the stage.", exampleMeaning: "現在男孩們和他們的粉絲都在舞臺上。（課文 Reading 原句）", note: "【認識字彙 #39】on the stage（在舞台上）。" }
    ],
    grammar: [
      {
        id: "g7a_u4_g1",
        title: "1. 詢問時間 (What time) 與詢問星期 (What day)",
        formula: "What time is the concert? → It's at 7 p.m. ｜ What time is it now? → It's six o'clock. ｜ What day is it today? → It's Friday.",
        explanation: "Unit 4 課文透過 Yuki 搞錯演唱會星期的搞笑烏龍，把三個必考時間問句串在一起：",
        examples: [
          { en: "Cody: What time is the concert?  Yuki: It's at 7 p.m. (問活動幾點，回答必加 at)", zh: "問：演唱會是幾點？ 答：在晚上七點。" },
          { en: "Cody: What time is it now?  Yuki: It's six o'clock. (問現在幾點，回答不加 at)", zh: "問：現在幾點？ 答：六點鐘。" },
          { en: "Zac: Wait! What day is it today?  Cody: It's Friday.  Zac: Isn't the concert on Saturday? (問星期幾)", zh: "問：今天星期幾？ 答：星期五。 柴克：演唱會難道不是在星期六嗎？（特定星期前加 on）" }
        ],
        tip: "課文否定疑問句 `Isn't the concert on Saturday?`（演唱會難道不是在週六嗎？），用來表達反問與提醒！"
      },
      {
        id: "g7a_u4_g2",
        title: "2. 現在進行式 (Be 動詞 + V-ing) 與課文 Reading 四大進行式片語",
        formula: "主詞 + am / are / is + V-ing... ｜ 疑問：What are you watching? / What are they doing?",
        explanation: "課文 Reading《A Meet-and-Greet》由記者 Mimi Wang 現場實況轉播，示範了四大現在進行式必考句：",
        examples: [
          { en: "1. I'm reporting from the meet-and-greet.\n2. The boys are taking pictures and shaking hands with their fans.\n3. They're signing pictures for their fans, too.\n4. Everyone is having a good time. (課文 Reading 原句)", zh: "注意介系詞搭配：shaking hands `with` their fans（和粉絲握手）vs. signing pictures `for` their fans（為粉絲簽名照片）！" }
        ],
        tip: "`Everyone`（每個人）視為單數主詞，後面一定要接單數 `is having a good time`（不可用 are）！"
      }
    ],
    dialogues: [
      {
        id: "g7a_u4_d1",
        title: "Unit 4 課文 Dialogue 原文：What Time Is the Concert? (OBA 演唱會是幾點？)",
        context: "課本 Dialogue 完整逐字原文：Yuki、Zac、Cody 討論韓團 OBA 的音樂影片並約好週六去演唱會，結果週五傍晚 Yuki 就急著催大家出門！",
        lines: [
          { speaker: "Yuki", en: "What are you watching, Zac?", zh: "柴克，你在看什麼？" },
          { speaker: "Zac", en: "OBA's music video.", zh: "OBA 的音樂影片。" },
          { speaker: "Yuki", en: "Who is OBA?", zh: "OBA 是誰？" },
          { speaker: "Zac", en: "It's a K-pop boy band. Here. Take a look at their video.", zh: "是一個韓國流行音樂的男孩樂團。來，看看他們的影片。" },
          { speaker: "Yuki", en: "Wow! All five boys are very cute, and their music is great.", zh: "哇！五個男孩全都很可愛，而且他們的音樂很棒。" },
          { speaker: "Cody", en: "Are you free this weekend, Yuki?", zh: "由紀，妳這週末有空嗎？" },
          { speaker: "Yuki", en: "Yes, I am.", zh: "有的，我有空。" },
          { speaker: "Cody", en: "Their concert is this Saturday. Let's go together.", zh: "他們的演唱會在這週六。我們一起去吧。" },
          { speaker: "Yuki", en: "Sure. I can't wait!", zh: "好啊。我等不及了！" },
          { speaker: "Yuki", en: "(Next day) Hey! Are you two ready for OBA's concert?", zh: "（隔天）嘿！你們兩個準備好要去 OBA 的演唱會了嗎？" },
          { speaker: "Cody", en: "What time is the concert?", zh: "演唱會是幾點？" },
          { speaker: "Yuki", en: "It's at 7 p.m.", zh: "在晚上七點。" },
          { speaker: "Cody", en: "What time is it now?", zh: "現在幾點？" },
          { speaker: "Yuki", en: "It's six o'clock.", zh: "六點鐘。" },
          { speaker: "Cody", en: "Oh no. Let's hurry.", zh: "噢不。我們快一點！" },
          { speaker: "Zac", en: "Wait! What day is it today?", zh: "等等！今天星期幾？" },
          { speaker: "Cody", en: "It's Friday.", zh: "星期五。" },
          { speaker: "Zac", en: "Isn't the concert on Saturday?", zh: "演唱會不是在星期六嗎？" },
          { speaker: "Yuki", en: "Oops.", zh: "哎呀（搞錯了）。" }
        ]
      },
      {
        id: "g7a_u4_d2",
        title: "Unit 4 課文 Reading 原文：A Meet-and-Greet (一場粉絲見面會)",
        context: "課本 Reading 完整逐字原文：記者王米米 (Mimi Wang) 在人氣樂團見面會現場進行實況報導。",
        lines: [
          { speaker: "Mimi", en: "It's Friday. Welcome to Music Party with Mimi.", zh: "今天是星期五。歡迎收看「米米的音樂派對」。" },
          { speaker: "Mimi", en: "This is Mimi Wang, and I'm reporting from the meet-and-greet of the popular band, OBA. Let's go take a look.", zh: "我是王米米，我正在人氣樂團 OBA 的見面會現場報導。我們一起去看看吧。" },
          { speaker: "Mimi", en: "Now the OBA boys and their fans are on the stage.", zh: "現在 OBA 的男孩們和他們的粉絲都在舞臺上。" },
          { speaker: "Mimi", en: "The boys are taking pictures and shaking hands with their fans.", zh: "男孩們正在和他們的粉絲拍照及握手。" },
          { speaker: "Mimi", en: "They're signing pictures for their fans, too.", zh: "他們也正在為粉絲們在照片上簽名。" },
          { speaker: "Mimi", en: "Everyone is having a good time. That's it for today's report.", zh: "每個人都玩得很開心。我們今天的報導就到這裡。" },
          { speaker: "Mimi", en: "You're watching Music Party with Mimi. I'm Mimi Wang. Good night.", zh: "您正在收看的是「米米的音樂派對」。我是王米米。晚安。" }
        ]
      }
    ],
    quizzes: [
      {
        id: "g7a_u4_q1",
        type: "choice",
        question: "【課文 Reading 真題】The boys are shaking hands ______ their fans, and they're signing pictures ______ their fans, too.",
        audioText: "The boys are shaking hands with their fans, and they're signing pictures for their fans, too.",
        options: ["with ; for", "for ; with", "to ; for", "with ; to"],
        answer: 0,
        explanation: "Unit 4 Reading 必考介系詞：shake hands with + 人（與某人握手）；sign pictures for + 人（為某人簽名照片）。"
      },
      {
        id: "g7a_u4_q2",
        type: "choice",
        question: "【課文 Reading 真題】Everyone ______ having a good time at the meet-and-greet now.",
        audioText: "Everyone is having a good time at the meet-and-greet now.",
        options: ["is", "are", "am", "be"],
        answer: 0,
        explanation: "Everyone（每個人）視為單數主詞，故搭配單數 Be 動詞 is。"
      },
      {
        id: "g7a_u4_q3",
        type: "unscramble",
        question: "請重組課文 Dialogue 原句：「你們兩個準備好要去 OBA 的演唱會了嗎？」",
        audioText: "Are you two ready for OBA's concert?",
        words: ["Are", "you", "two", "ready", "for", "OBA's", "concert?"],
        answer: "Are you two ready for OBA's concert?",
        explanation: "Be ready for... 疑問句：Are you two ready for OBA's concert?"
      }
    ]
  },

  // ==========================================================================
  // Review 2: 第二次段考總複習 (Unit 3 ~ Unit 4)
  // ==========================================================================
  {
    id: "g7a_r2",
    code: "Review 2",
    title: "Review 2：第二次段考總複習 (Unit 3 ~ U4)",
    subtitle: "整合 Unit 3 祈使句與 Unit 4 現在進行式、課文高頻必考片語與時間表達",
    badgeColor: "#ea580c",
    vocab: [
      { id: "g7a_r2_v1", word: "I can't wait!", reading: "/aɪ kænt wet/", pos: "phr.", meaning: "我等不及了！（表非常期待）", example: "Their concert is this Saturday. Sure. I can't wait!", exampleMeaning: "他們的演唱會在這週六。好啊，我等不及了！", note: "Unit 4 Dialogue 必考口語回應。" },
      { id: "g7a_r2_v2", word: "Time for class.", reading: "/taɪm fɔr klæs/", pos: "phr.", meaning: "上課時間到了。", example: "Cody Wei! Wake up! Time for class.", exampleMeaning: "魏寇弟！醒醒！上課了。", note: "It's time for + 名詞（該是…的時間了）。" },
      { id: "g7a_r2_v3", word: "check ... for ...", reading: "/tʃɛk fɔr/", pos: "phr.", meaning: "檢查…是否有…", example: "Check the test tubes for cracks.", exampleMeaning: "檢查試管有無裂痕。", note: "Unit 3 Reading 必考介系詞 for。" },
      { id: "g7a_r2_v4", word: "sign pictures for...", reading: "/saɪn ˋpɪktʃɚz fɔr/", pos: "phr.", meaning: "為（某人）在照片上簽名", example: "They're signing pictures for their fans, too.", exampleMeaning: "他們也正在為粉絲們在照片上簽名。", note: "Unit 4 Reading 必考介系詞 for。" },
      { id: "g7a_r2_v5", word: "shake hands with...", reading: "/ʃek hændz wɪð/", pos: "phr.", meaning: "與（某人）握手", example: "The boys are shaking hands with their fans.", exampleMeaning: "男孩們正在與粉絲握手。", note: "Unit 4 Reading 必考介系詞 with。" },
      { id: "g7a_r2_v6", word: "have a good time", reading: "/hæv ə gʊd taɪm/", pos: "phr.", meaning: "玩得開心", example: "Everyone is having a good time.", exampleMeaning: "每個人都玩得很開心。", note: "進行式為 having a good time。" },
      { id: "g7a_r2_v7", word: "Let's go take a look.", reading: "/lɛts go tek ə lʊk/", pos: "phr.", meaning: "我們一起去看看吧。", example: "I'm reporting from the meet-and-greet. Let's go take a look.", exampleMeaning: "我在見面會現場報導。我們一起去看看吧。", note: "go / come 後可接原形動詞 take a look。" },
      { id: "g7a_r2_v8", word: "half / quarter", reading: "/hæf/ /ˋkwɔrtɚ/", pos: "n.", meaning: "三十分鐘（半小時）／ 十五分鐘（一刻鐘）", example: "It's half past six (6:30). / It's a quarter to seven (6:45).", exampleMeaning: "現在是六點半。／現在是差一刻鐘七點。", note: "時間逆讀法必備單字。" },
      { id: "g7a_r2_v9", word: "listen to", reading: "/ˋlɪsn tu/", pos: "phr.", meaning: "聽；傾聽", example: "Listen to your teacher carefully.", exampleMeaning: "仔細聽老師說話。", note: "listen 接對象必加 to。" },
      { id: "g7a_r2_v10", word: "look at", reading: "/lʊk æt/", pos: "phr.", meaning: "看；注視", example: "Guys, look at this. It's a magic door.", exampleMeaning: "各位，來看看這個。它是個魔法門。", note: "look 接對象必加 at。" }
    ],
    grammar: [
      {
        id: "g7a_r2_g1",
        title: "【第二次段考必考】祈使句 vs. 現在進行式 ＆ 介系詞大統整",
        formula: "Cody, wake up! (有逗號→祈使句原形V) vs. Cody is waking up now. (無逗號→現在進行式)",
        explanation: "第二次段考重點在於分辨何時用原形動詞（祈使句、Let's 後、can 後），何時用 V-ing（Be 動詞後表正在進行）：",
        examples: [
          { en: "Don't talk in class! Listen! The teacher is talking now.", zh: "前句命令「不要說話」用 Don't talk；後句「聽！老師正在說話」用 is talking。" }
        ],
        tip: "看到 `this Saturday / this weekend / today / tonight`，前面絕對不加介系詞 `on / in / at`！"
      }
    ],
    dialogues: [
      {
        id: "g7a_r2_d1",
        title: "Review 2 第二次段考綜合閱讀複習",
        context: "整合 Unit 3 與 Unit 4 課文重點。",
        lines: [
          { speaker: "Cody", en: "Hey, Zac and Yuki! What are you doing in the lab?", zh: "嘿，柴克和由紀！你們正在實驗室裡做什麼？" },
          { speaker: "Zac", en: "We are washing the test tubes after class. Please don't run in the lab, Cody!", zh: "我們下課後正在清洗試管。寇弟，請不要在實驗室裡奔跑！" },
          { speaker: "Yuki", en: "Hurry up, guys! It's 5:30 p.m. Music Party with Mimi is at 6 o'clock tonight. Let's go home and watch it together!", zh: "快一點，各位！現在下午五點半了。米米的音樂派對在今晚六點播出。我們回家一起看吧！" }
        ]
      }
    ],
    quizzes: [
      {
        id: "g7a_r2_q1",
        type: "choice",
        question: "【段考真題】Zac, ______ on those rocks! Look! That dinosaur ______ up now!",
        audioText: "Zac, don't jump on those rocks! Look! That dinosaur is waking up now!",
        options: ["don't jump ; is waking", "not jump ; wakes", "don't jumping ; is waking", "aren't jump ; waking"],
        answer: 0,
        explanation: "第一格 Zac 後有逗號，為否定祈使句 don't jump；第二格有 Look! 與 now，為現在進行式 is waking。"
      }
    ]
  },

  // ==========================================================================
  // Unit 5: What's the Date? (完整 45 個課本單字與片語)
  // ==========================================================================
  {
    id: "g7a_u5",
    code: "Unit 5",
    title: "What's the Date?",
    subtitle: "完整收錄課本 45 個單字與片語 ‧ 課文原文：Dialogue (感恩節與生日 & 金想吃第二隻火雞腿) & Reading (The Christmas Dinner 農場動物驚魂記)",
    badgeColor: "#0d9488",
    vocab: [
      { id: "g7a_u5_v1", word: "date", reading: "/det/", pos: "n.", meaning: "日期", example: "What's the date today? It's November twenty-first.", exampleMeaning: "今天是幾號？十一月二十一號。（課文 Dialogue 原句）", note: "【課本單字 #1】What's the date today?（問幾月幾號）。" },
      { id: "g7a_u5_v2", word: "November", reading: "/noˋvɛmbɚ/", pos: "n.", meaning: "十一月 (Nov.)", example: "It's on the fourth Thursday of November.", exampleMeaning: "它是在十一月的第四個星期四。（課文 Dialogue 原句）", note: "【課本單字 #2】單純在某月用 in November。" },
      { id: "g7a_u5_v3", word: "first", reading: "/fɝst/", pos: "ord.", meaning: "第一（的）(1st)", example: "It's November twenty-first.", exampleMeaning: "今天是十一月二十一號。（課文 Dialogue 原句）", note: "【課本單字 #3】twenty-first（第21 / 21號）。" },
      { id: "g7a_u5_v4", word: "Thanksgiving", reading: "/͵θæŋksˋgɪvɪŋ/", pos: "n.", meaning: "感恩節", example: "Thanksgiving is next week. It's an important holiday in the USA.", exampleMeaning: "感恩節就在下個星期。這是美國一個重要的節日。（課文 Dialogue 原句）", note: "【課本單字 #4】美國感恩節在11月第四個週四。" },
      { id: "g7a_u5_v5", word: "next", reading: "/nɛkst/", pos: "adj. / adv.", meaning: "下一個（的）", example: "Thanksgiving is next week.", exampleMeaning: "感恩節就在下個星期。（課文 Dialogue 原句）", note: "【課本單字 #5】next week / next month 前不加介系詞！" },
      { id: "g7a_u5_v6", word: "important", reading: "/ɪmˋpɔrtnt/", pos: "adj.", meaning: "重要的", example: "It's an important holiday in the USA.", exampleMeaning: "這是美國一個重要的節日。", note: "【課本單字 #6】母音開頭：an important holiday。" },
      { id: "g7a_u5_v7", word: "holiday", reading: "/ˋhɑlə͵de/", pos: "n.", meaning: "節日；假日", example: "Thanksgiving is an important holiday in the USA.", exampleMeaning: "感恩節是美國一個重要的節日。", note: "【課本單字 #7】on a holiday。" },
      { id: "g7a_u5_v8", word: "when", reading: "/wɛn/", pos: "adv. / conj.", meaning: "何時；什麼時候", example: "When is it? / When can we eat? I'm hungry.", exampleMeaning: "它是在什麼時候？／我們什麼時候可以吃飯？我餓了。（課文 Dialogue 原句）", note: "【課本單字 #8】詢問日期、月份、星期皆可用 When。" },
      { id: "g7a_u5_v9", word: "fourth", reading: "/fɔrθ/", pos: "ord.", meaning: "第四（的）(4th)", example: "It's on the fourth Thursday of November.", exampleMeaning: "它是在十一月的第四個星期四。", note: "【課本單字 #9】four + th = fourth。" },
      { id: "g7a_u5_v10", word: "birthday", reading: "/ˋbɝθ͵de/", pos: "n.", meaning: "生日", example: "Oh, my birthday is also next week. It's the day before Thanksgiving.", exampleMeaning: "噢，我的生日也是在下個星期。在感恩節的前一天。（課文 Dialogue 原句）", note: "【課本單字 #10】on one's birthday。" },
      { id: "g7a_u5_v11", word: "also", reading: "/ˋɔlso/", pos: "adv.", meaning: "也（放在 Be 動詞後、一般動詞前）", example: "Oh, my birthday is also next week.", exampleMeaning: "噢，我的生日也是在下個星期。（課文 Dialogue 原句）", note: "【課本單字 #11】also 放句中（Be動詞後）；too 放肯定句尾。" },
      { id: "g7a_u5_v12", word: "before", reading: "/bɪˋfɔr/", pos: "prep. / conj.", meaning: "在…之前", example: "It's the day before Thanksgiving.", exampleMeaning: "在感恩節的前一天。（課文 Dialogue 原句）", note: "【課本單字 #12】相反詞：after（在…之後）。" },
      { id: "g7a_u5_v13", word: "around", reading: "/əˋraʊnd/", pos: "prep. / adv.", meaning: "環繞；在…周圍；四處", example: "Let's go around the table and give our thanks. / Kelly the cow is running around.", exampleMeaning: "我們來繞著餐桌依序表達感謝吧。／凱莉牛正在四處奔跑。（課文 Dialogue & Reading 原句）", note: "【課本單字 #13】go around the table；run around（到處跑）。" },
      { id: "g7a_u5_v14", word: "give", reading: "/gɪv/", pos: "v.", meaning: "給予；表達", example: "Let's go around the table and give our thanks.", exampleMeaning: "我們來繞著桌子依序表達我們的感謝吧。（課文 Dialogue 原句）", note: "【課本單字 #14】現在分詞去 e 加 ing：giving。" },
      { id: "g7a_u5_v15", word: "thankful", reading: "/ˋθæŋkfəl/", pos: "adj.", meaning: "感謝的；感激的", example: "I'm thankful for our family's handsome cook. / I'm thankful for my family.", exampleMeaning: "我要感謝我們家的帥氣主廚。／我要感謝我的家庭。（課文 Dialogue 原句）", note: "【課本單字 #15】🔥 be thankful for + 人/事物（感謝…）。" },
      { id: "g7a_u5_v16", word: "How about...?", reading: "/haʊ əˋbaʊt/", pos: "phr.", meaning: "…如何呢？；那…呢？（= What about...?）", example: "I'm thankful for my family. How about you, girls?", exampleMeaning: "我要感謝我的家庭。那妳們呢，女孩們？（課文 Dialogue 原句）", note: "【課本片語 #16】about 是介系詞，後面若接代名詞要用受格 (you/him/us)。" },
      { id: "g7a_u5_v17", word: "turkey leg", reading: "/ˋtɝkɪ lɛg/", pos: "n.", meaning: "火雞腿（turkey：火雞）", example: "And I'm thankful for this turkey leg. I'm ready for the second leg.", exampleMeaning: "然後我要感謝這隻火雞腿。我已經準備好要吃第二隻了。（課文 Dialogue 原句）", note: "【課本單字 #17】Teddy the turkey（課文 Reading 的泰德火雞）。" },
      { id: "g7a_u5_v18", word: "second", reading: "/ˋsɛkənd/", pos: "ord.", meaning: "第二（的）(2nd)", example: "I'm ready for the second leg.", exampleMeaning: "我已經準備好要吃第二隻（火雞腿）了。（課文 Dialogue 原句）", note: "【課本單字 #18】the second + 單數名詞。" },
      { id: "g7a_u5_v19", word: "third", reading: "/θɝd/", pos: "ord.", meaning: "第三（的）(3rd)", example: "March is the third month of the year.", exampleMeaning: "三月是一年中的第三個月。", note: "【課本單字 #19】1st (first), 2nd (second), 3rd (third)。" },
      { id: "g7a_u5_v20", word: "month", reading: "/mʌnθ/", pos: "n.", meaning: "月份；月", example: "Which month is your birthday in?", exampleMeaning: "你的生日在哪一個月份？", note: "【課本單字 #20】twelve months in a year。" },
      { id: "g7a_u5_v21", word: "January", reading: "/ˋdʒænjʊ͵ɛrɪ/", pos: "n.", meaning: "一月 (Jan.)", example: "New Year's Day is on January first.", exampleMeaning: "元旦在一月一號。", note: "【課本單字 #21】第一個月。" },
      { id: "g7a_u5_v22", word: "February", reading: "/ˋfɛbrʊ͵ɛrɪ/", pos: "n.", meaning: "二月 (Feb.)", example: "February is the second month of the year.", exampleMeaning: "二月是一年中的第二個月。", note: "【課本單字 #22】注意拼字 Feb-ru-ary。" },
      { id: "g7a_u5_v23", word: "March", reading: "/mɑrtʃ/", pos: "n.", meaning: "三月 (Mar.)", example: "The school party is in March.", exampleMeaning: "學校派對在三月。", note: "【課本單字 #23】第三個月。" },
      { id: "g7a_u5_v24", word: "April", reading: "/ˋeprəl/", pos: "n.", meaning: "四月 (Apr.)", example: "April is the fourth month of the year.", exampleMeaning: "四月是一年中的第四個月。", note: "【課本單字 #24】第四個月。" },
      { id: "g7a_u5_v25", word: "May", reading: "/me/", pos: "n.", meaning: "五月", example: "Mother's Day is on the second Sunday of May.", exampleMeaning: "母親節在五月的第二個星期日。", note: "【課本單字 #25】第五個月。" },
      { id: "g7a_u5_v26", word: "June", reading: "/dʒun/", pos: "n.", meaning: "六月 (Jun.)", example: "My birthday is in June.", exampleMeaning: "我的生日在六月。", note: "【課本單字 #26】第六個月。" },
      { id: "g7a_u5_v27", word: "July", reading: "/dʒʊˋlaɪ/", pos: "n.", meaning: "七月 (Jul.)", example: "It is very hot in July.", exampleMeaning: "七月天氣非常炎熱。", note: "【課本單字 #27】第七個月。" },
      { id: "g7a_u5_v28", word: "August", reading: "/ˋɔgəst/", pos: "n.", meaning: "八月 (Aug.)", example: "Father's Day in Taiwan is on August eighth.", exampleMeaning: "台灣的父親節在八月八日。", note: "【課本單字 #28】第八個月。" },
      { id: "g7a_u5_v29", word: "September", reading: "/sɛpˋtɛmbɚ/", pos: "n.", meaning: "九月 (Sep.)", example: "Teacher's Day is on September twenty-eighth.", exampleMeaning: "教師節在九月二十八日。", note: "【課本單字 #29】第九個月 (the ninth month)。" },
      { id: "g7a_u5_v30", word: "October", reading: "/ɑkˋtobɚ/", pos: "n.", meaning: "十月 (Oct.)", example: "Halloween is on October thirty-first.", exampleMeaning: "萬聖節在十月三十一日。", note: "【課本單字 #30】第十個月。" },
      { id: "g7a_u5_v31", word: "December", reading: "/dɪˋsɛmbɚ/", pos: "n.", meaning: "十二月 (Dec.)", example: "Today is December 24, and it is Christmas Eve.", exampleMeaning: "今天是十二月二十四號，也就是聖誕夜。（課文 Reading 原句）", note: "【課本單字 #31】第十二個月 (the twelfth month)。" },
      { id: "g7a_u5_v32", word: "New Year's Eve", reading: "/͵nju jɪrz ˋiv/", pos: "n.", meaning: "元旦前夕；跨年夜（12月31日）", example: "New Year's Eve is on December thirty-first.", exampleMeaning: "跨年夜是在十二月三十一日。", note: "【課本單字 #32】Christmas Eve（12月24日聖誕夜）。" },
      { id: "g7a_u5_v33", word: "dinner", reading: "/ˋdɪnɚ/", pos: "n.", meaning: "晚餐；正餐", example: "The Christmas dinner is the fish in the kitchen.", exampleMeaning: "聖誕晚餐是廚房裡的那條魚。（課文 Reading 結尾原句）", note: "【課本單字 #33】Unit 5 Reading 標題 The Christmas Dinner。" },
      { id: "g7a_u5_v34", word: "animal", reading: "/ˋænəm!/", pos: "n.", meaning: "動物", example: "They are very happy, but the animals on their farm are not.", exampleMeaning: "他們很開心，但是他們農場裡的動物可不這麼覺得。（課文 Reading 原句）", note: "【課本單字 #34】on the farm（在農場上）。" },
      { id: "g7a_u5_v35", word: "nervous", reading: "/ˋnɝvəs/", pos: "adj.", meaning: "緊張不安的", example: "Joe's wife is walking to the animals. The animals are nervous.", exampleMeaning: "喬的太太正朝動物們走去。動物們都好緊張。（課文 Reading 原句）", note: "【課本單字 #35】Unit 5 Reading 核心形容詞。" },
      { id: "g7a_u5_v36", word: "hide", reading: "/haɪd/", pos: "v.", meaning: "躲藏（現在分詞：hiding）", example: "Peter the pig is hiding in the mud.", exampleMeaning: "彼得豬正躲在泥巴裡。（課文 Reading 原句）", note: "【課本單字 #36】去不發音 e 加 ing → hiding。" },
      { id: "g7a_u5_v37", word: "mud", reading: "/mʌd/", pos: "n.", meaning: "【認識字彙】泥巴（不可數）", example: "Peter the pig is hiding in the mud.", exampleMeaning: "彼得豬正躲在泥巴裡。", note: "【認識字彙 #37】in the mud。" },
      { id: "g7a_u5_v38", word: "cow", reading: "/kaʊ/", pos: "n.", meaning: "母牛；乳牛", example: "Kelly the cow is running around.", exampleMeaning: "凱莉牛正在四處奔跑（跑來跑去）。（課文 Reading 原句）", note: "【課本單字 #38】Ruby the rabbit is jumping up and down." },
      { id: "g7a_u5_v39", word: "cry out", reading: "/kraɪ aʊt/", pos: "phr.", meaning: "大聲呼喊；哭喊", example: "Teddy the turkey is crying out, 'Oh no! Don't eat me! I'm small and thin.'", exampleMeaning: "泰德火雞正大聲哭喊著：「喔，不！不要吃我！我又小又瘦。」（課文 Reading 原句）", note: "【課本片語 #39】cry 直接加 ing → crying out。" },
      { id: "g7a_u5_v40", word: "think", reading: "/θɪŋk/", pos: "v.", meaning: "想；思考；認為", example: "Everyone is thinking, 'Who is the lucky animal?'", exampleMeaning: "大家心裡都在想：「誰會是那隻『幸運』的動物呢？」（課文 Reading 原句）", note: "【課本單字 #40】Everyone is thinking..." },
      { id: "g7a_u5_v41", word: "lucky", reading: "/ˋlʌkɪ/", pos: "adj.", meaning: "幸運的", example: "Everyone is thinking, 'Who is the lucky animal?'", exampleMeaning: "大家都在想：「誰會是那個『幸運兒』？」", note: "【課本單字 #41】文中加引號 'lucky' 是反諷被選中當聖誕大餐！" },
      { id: "g7a_u5_v42", word: "thank goodness", reading: "/θæŋk ˋgʊdnɪs/", pos: "phr.", meaning: "謝天謝地；幸好", example: "Thank goodness! Joe's wife is only taking a walk.", exampleMeaning: "謝天謝地！喬的太太只是在散步而已。（課文 Reading 原句）", note: "【課本片語 #42】表示鬆了一口氣。" },
      { id: "g7a_u5_v43", word: "only", reading: "/ˋonlɪ/", pos: "adv. / adj.", meaning: "只是；僅僅；唯一的", example: "Joe's wife is only taking a walk. The animals on the farm are safe.", exampleMeaning: "喬的太太只是在散步而已。農場裡的動物都很安全。（課文 Reading 原句）", note: "【課本單字 #43】放在 Be 動詞後、V-ing 前。" },
      { id: "g7a_u5_v44", word: "fifth / eighth / ninth", reading: "/fɪfθ/ /etθ/ /naɪnθ/", pos: "ord.", meaning: "第五 (5th) ／ 第八 (8th) ／ 第九 (9th)", example: "May is the fifth month, August is the eighth, and September is the ninth.", exampleMeaning: "五月是第五個月、八月是第八個月、九月是第九個月。", note: "【序數必考 #44】five→fifth, eight→eighth, nine→ninth（去 e！）。" },
      { id: "g7a_u5_v45", word: "twelfth / twentieth", reading: "/twɛlfθ/ /ˋtwɛntɪɪθ/", pos: "ord.", meaning: "第十二 (12th) ／ 第二十 (20th)", example: "December is the twelfth month of the year.", exampleMeaning: "十二月是一年中的第十二個月。", note: "【序數必考 #45】twelve→twelfth, twenty→twentieth。" }
    ],
    grammar: [
      {
        id: "g7a_u5_g1",
        title: "1. 詢問日期 (What's the date) 與序數 (Ordinal Numbers) 規則",
        formula: "What's the date today? → It's + 月份 + (the) + 序數. ｜ When is...? → It's on + 日期 / in + 月份.",
        explanation: "Unit 5 課文透過感恩節（11月第四個星期四）與聖誕夜（12月24日）完整教學日期與序數用法：",
        examples: [
          { en: "Jamie: What's the date today?  Yuki: It's November twenty-first. (課文原句)", zh: "詢問今天幾號，回答不加介系詞 on；21號讀作 twenty-first（只變個位數為序數）。" },
          { en: "Yuki: When is it?  Jamie: It's on the fourth Thursday of November. This year, it's on the twenty-eighth. (課文原句)", zh: "When 問何時，特定某天前必加介系詞 `on`！" },
          { en: "🎵 序數變化滿分口訣：一二三特殊記 (first, second, third)，八去 t (eighth)、九去 e (ninth)，ve 要用 f 替 (fifth, twelfth)，ty 變成 tie 再加 th (twentieth)，遇到幾十幾只變個位就可以！", zh: "背熟口訣，拼字零失分！" }
        ],
        tip: "課文原句陷阱：`It's the day before Thanksgiving.`（那是感恩節的前一天）vs. `My baby brother's birthday is on that day, too.`（在那一天用 `on that day`）！"
      },
      {
        id: "g7a_u5_g2",
        title: "2. 時間介系詞 (in / on / at) 與零介系詞 (next / this / every)",
        formula: "in + 年/月/季節/早午晚 ｜ on + 特定日期/星期/節日Day或Eve/特定某天早午晚 ｜ at + 點鐘/night/noon",
        explanation: "課文 Dialogue 特別出現了 `On the night of Thanksgiving` 與 `Thanksgiving is next week` 兩大段考考點：",
        examples: [
          { en: "in the evening / at night → on the night of Thanksgiving / on Christmas Eve", zh: "雖然單純在夜晚是 `at night`，但後面指定了「感恩節的當晚 (the night of Thanksgiving)」，屬於特定某天晚上，必須改用 `on`！" },
          { en: "Thanksgiving is next week. / My birthday is also next week. (課文原句)", zh: "next week / this year / today 前面絕對不加 on 或 in！" }
        ],
        tip: "看到 `______ the night of Thanksgiving` 或 `______ the morning of December 24`，因為限定了特定某天，一律選 `on`！"
      }
    ],
    dialogues: [
      {
        id: "g7a_u5_d1",
        title: "Unit 5 課文 Dialogue 原文：What's the Date? (感恩節與生日)",
        context: "課本 Dialogue 完整逐字原文：【Part 1: At school】Jamie 與 Yuki 討論感恩節日期與生日巧合；【Part 2: On the night of Thanksgiving】全家人圍著餐桌表達感謝，貪吃的 Kim 只想吃第二隻火雞腿！",
        lines: [
          { speaker: "Jamie", en: "(At school) What's the date today?", zh: "（在學校）今天是幾號？" },
          { speaker: "Yuki", en: "It's November twenty-first.", zh: "十一月二十一號。" },
          { speaker: "Jamie", en: "Thanksgiving is next week. It's an important holiday in the USA.", zh: "感恩節就在下個星期。這是美國一個重要的節日。" },
          { speaker: "Yuki", en: "When is it?", zh: "它是在什麼時候？" },
          { speaker: "Jamie", en: "It's on the fourth Thursday of November. This year, it's on the twenty-eighth.", zh: "十一月的第四個星期四。今年是在二十八號。" },
          { speaker: "Yuki", en: "Oh, my birthday is also next week. It's the day before Thanksgiving.", zh: "噢，我的生日也是在下個星期。在感恩節的前一天。" },
          { speaker: "Jamie", en: "My baby brother's birthday is on that day, too.", zh: "我小弟弟的生日也在那一天。" },
          { speaker: "Kim", en: "(On the night of Thanksgiving) When can we eat? I'm hungry.", zh: "（在感恩節當晚）我們什麼時候可以吃飯？我餓了。" },
          { speaker: "Mom", en: "Wait. Let's go around the table and give our thanks. I'm thankful for our family's handsome cook.", zh: "等一下。我們來繞著餐桌依序表達我們的感謝吧。我要感謝我們家的帥氣主廚。" },
          { speaker: "Dad", en: "I'm thankful for my family. How about you, girls?", zh: "我要感謝我的家庭。那妳們呢，女孩們？" },
          { speaker: "Jamie", en: "I'm thankful for my dear brother and sister.", zh: "我要感謝我親愛的弟弟和妹妹。" },
          { speaker: "Kim", en: "Hmm... and I'm thankful for this turkey leg. I'm ready for the second leg.", zh: "嗯……然後我要感謝這隻火雞腿。我已經準備好要吃第二隻了。" },
          { speaker: "Mom", en: "Kim!", zh: "金！" }
        ]
      },
      {
        id: "g7a_u5_d2",
        title: "Unit 5 課文 Reading 原文：The Christmas Dinner (聖誕晚餐)",
        context: "課本 Reading 完整逐字原文：12月24日聖誕夜傍晚，農場裡的動物看到老闆娘走過來嚇得四處躲藏，結果虛驚一場！",
        lines: [
          { speaker: "Reading", en: "Today is December 24, and it is Christmas Eve. It's Joe and his wife's favorite time of the year.", zh: "今天是十二月二十四號，也就是聖誕夜。這是喬跟他太太一年中最喜愛的時節。" },
          { speaker: "Reading", en: "They are very happy, but the animals on their farm are not.", zh: "他們很開心，但是他們農場裡的動物可不這麼覺得。" },
          { speaker: "Reading", en: "It is 6 p.m. Joe is cooking in the kitchen, and Joe's wife is walking to the animals. The animals are nervous.", zh: "現在是傍晚六點。喬正在廚房做飯，而喬的太太正朝動物們走去。動物們都好緊張。" },
          { speaker: "Reading", en: "Peter the pig is hiding in the mud. Kelly the cow is running around. Ruby the rabbit is jumping up and down.", zh: "彼得豬正躲在泥巴裡。凱莉牛正在跑來跑去。茹比兔正在跳上跳下。" },
          { speaker: "Reading", en: "Teddy the turkey is crying out, 'Oh no! Don't eat me! I'm small and thin.'", zh: "泰德火雞正大聲哭喊著：「喔，不！不要吃我！我又小又瘦。」" },
          { speaker: "Reading", en: "Everyone is thinking, 'Who is the \"lucky\" animal?'", zh: "大家都在想：「誰會是那隻『幸運』的動物呢？」" },
          { speaker: "Reading", en: "Thank goodness! Joe's wife is only taking a walk. The animals on the farm are safe. The Christmas dinner is the fish in the kitchen.", zh: "謝天謝地！喬的太太只是在散步而已。農場裡的動物都很安全。聖誕晚餐是廚房裡的那條魚。" }
        ]
      }
    ],
    quizzes: [
      {
        id: "g7a_u5_q1",
        type: "choice",
        question: "【課文 Dialogue 真題】______ the night of Thanksgiving, everyone goes ______ the table and gives thanks.",
        audioText: "On the night of Thanksgiving, everyone goes around the table and gives thanks.",
        options: ["On ; around", "At ; around", "In ; between", "On ; before"],
        answer: 0,
        explanation: "特定節日的夜晚 (the night of Thanksgiving) 介系詞必用 On；繞著餐桌依序表達感謝為 go around the table。"
      },
      {
        id: "g7a_u5_q2",
        type: "choice",
        question: "【課文 Reading 真題】Peter the pig is ______ in the mud, and Teddy the turkey is ______ out, 'Don't eat me!'",
        audioText: "Peter the pig is hiding in the mud, and Teddy the turkey is crying out, Don't eat me!",
        options: ["hiding ; crying", "hideing ; crying", "hiding ; criing", "hide ; cry"],
        answer: 0,
        explanation: "hide 字尾有不發音 e，去 e 加 ing 為 hiding；cry 直接加 ing 為 crying。"
      },
      {
        id: "g7a_u5_q3",
        type: "unscramble",
        question: "請重組課文 Dialogue 原句：「我要感謝我們家的帥氣主廚。」",
        audioText: "I'm thankful for our family's handsome cook.",
        words: ["I'm", "thankful", "for", "our", "family's", "handsome", "cook."],
        answer: "I'm thankful for our family's handsome cook.",
        explanation: "課文必背句型：I'm thankful for + 感謝的對象。"
      }
    ]
  },

  // ==========================================================================
  // Unit 6: There Are Some Elephants over There (完整 40 個課本單字與片語)
  // ==========================================================================
  {
    id: "g7a_u6",
    code: "Unit 6",
    title: "There Are Some Elephants over There",
    subtitle: "完整收錄課本 40 個單字與片語 ‧ 課文原文：Dialogue (In Kenya 肯亞野生動物) & Reading (Oxpeckers and Zebras 牛椋鳥與斑馬互利共生)",
    badgeColor: "#16a34a",
    vocab: [
      { id: "g7a_u6_v1", word: "lion", reading: "/ˋlaɪən/", pos: "n.", meaning: "獅子", example: "Look. There's a lion over there.", exampleMeaning: "妳看。那邊有一隻獅子。（課文 Dialogue 原句）", note: "【課本單字 #1】The king of animals（萬獸之王）。" },
      { id: "g7a_u6_v2", word: "over there", reading: "/ˋovɚ ðɛr/", pos: "phr.", meaning: "在那裡；在那邊", example: "There are some elephants over there.", exampleMeaning: "那邊有一些大象。（課文標題）", note: "【課本片語 #2】over here（在這邊）。" },
      { id: "g7a_u6_v3", word: "king", reading: "/kɪŋ/", pos: "n.", meaning: "國王；君王", example: "Wow. The king of animals.", exampleMeaning: "哇。萬獸之王。（課文 Dialogue 原句）", note: "【課本單字 #3】the king of...（…之王）。" },
      { id: "g7a_u6_v4", word: "some", reading: "/sʌm/", pos: "adj. / pron.", meaning: "一些（的）（用於肯定句）", example: "There are some elephants behind the lion.", exampleMeaning: "那隻獅子後面有一些大象。（課文 Dialogue 原句）", note: "【課本單字 #4】肯定句用 some，否定與疑問句用 any。" },
      { id: "g7a_u6_v5", word: "elephant", reading: "/ˋɛləfənt/", pos: "n.", meaning: "大象", example: "The baby elephants are so cute, and they are playing with their parents.", exampleMeaning: "大象寶寶好可愛喔，牠們正在跟牠們的父母玩耍呢。（課文 Dialogue 原句）", note: "【課本單字 #5】母音 /ɛ/ 開頭：an elephant。" },
      { id: "g7a_u6_v6", word: "so", reading: "/so/", pos: "adv.", meaning: "如此地；這麼；非常", example: "The baby elephants are so cute! / So beautiful, right?", exampleMeaning: "大象寶寶好可愛喔！／牠們好美麗，對吧？（課文 Dialogue 原句）", note: "【課本單字 #6】程度副詞，修飾形容詞（so cute）。" },
      { id: "g7a_u6_v7", word: "Kenya", reading: "/ˋkɛnjə/", pos: "n.", meaning: "【認識字彙】肯亞（東非國家）", example: "Zac and Yuki are watching wild animals in Kenya.", exampleMeaning: "柴克和由紀正在肯亞觀賞野生動物。", note: "【認識字彙 #7】Unit 6 Dialogue 場景 (In Kenya)。" },
      { id: "g7a_u6_v8", word: "never", reading: "/ˋnɛvɚ/", pos: "adv.", meaning: "從不；絕不", example: "Father elephants are never in the herd with their family.", exampleMeaning: "大象爸爸從來不會跟牠們的家人生活在同一個象群裡面。（課文 Dialogue 原句）", note: "【課本單字 #8】放在 Be 動詞 (are) 的後面！" },
      { id: "g7a_u6_v9", word: "herd", reading: "/hɝd/", pos: "n.", meaning: "【認識字彙】獸群；象群", example: "Father elephants are never in the herd with their family.", exampleMeaning: "大象爸爸從來不會跟牠們的家人生活在同一個象群裡面。", note: "【認識字彙 #9】in the herd（在獸群/象群中）。" },
      { id: "g7a_u6_v10", word: "any", reading: "/ˋɛnɪ/", pos: "adj. / pron.", meaning: "任何（的）（用於否定句與疑問句）", example: "Are there any tigers in Africa? No, there aren't.", exampleMeaning: "非洲有任何老虎嗎？不，沒有。（課文 Dialogue 原句）", note: "【課本單字 #10】Are there any + 複數名詞...?" },
      { id: "g7a_u6_v11", word: "tiger", reading: "/ˋtaɪgɚ/", pos: "n.", meaning: "老虎", example: "No, there aren't. Tigers are from Asia.", exampleMeaning: "不，沒有。老虎來自亞洲。（課文 Dialogue 原句）", note: "【課本單字 #11】be from...（來自…）。" },
      { id: "g7a_u6_v12", word: "Africa / Asia", reading: "/ˋæfrɪkə/ /ˋeʒə/", pos: "n.", meaning: "非洲 ／ 亞洲", example: "Are there any tigers in Africa? No, there aren't. Tigers are from Asia.", exampleMeaning: "非洲有任何老虎嗎？不，沒有。老虎來自亞洲。（課文 Dialogue 原句）", note: "【課本單字 #12】大洲名稱字首大寫。" },
      { id: "g7a_u6_v13", word: "many", reading: "/ˋmɛnɪ/", pos: "adj. / pron.", meaning: "許多的（接複數可數名詞）", example: "Oh, look over there. There are many zebras.", exampleMeaning: "喔，你看那裡。有許多斑馬。（課文 Dialogue 原句）", note: "【課本單字 #13】many + 複數可數名詞。" },
      { id: "g7a_u6_v14", word: "zebra", reading: "/ˋzibrə/", pos: "n.", meaning: "斑馬", example: "What's that on the zebra's back?", exampleMeaning: "那個在斑馬背上的是什麼？（課文 Dialogue 原句）", note: "【課本單字 #14】Unit 6 Reading 主角動物。" },
      { id: "g7a_u6_v15", word: "back", reading: "/bæk/", pos: "n.", meaning: "背部；後面", example: "What's that on the zebra's back?", exampleMeaning: "那個在斑馬背上的是什麼？", note: "【課本單字 #15】on the zebra's back（在斑馬背上）。" },
      { id: "g7a_u6_v16", word: "oxpecker", reading: "/ˋɑks͵pɛkɚ/", pos: "n.", meaning: "【認識字彙】牛椋鳥", example: "An oxpecker. Oxpeckers are a big help to zebras.", exampleMeaning: "那是一隻牛椋鳥。牛椋鳥對斑馬幫助很大。（課文 Dialogue 原句）", note: "【認識字彙 #16】母音開頭：an oxpecker。" },
      { id: "g7a_u6_v17", word: "help", reading: "/hɛlp/", pos: "n. / v.", meaning: "幫助；幫忙", example: "Oxpeckers are a big help to zebras. / In the animal world, some animals can help each other.", exampleMeaning: "牛椋鳥對斑馬幫助很大。／在動物世界裡，有些動物能夠互相幫助。（課文原句）", note: "【課本單字 #17】🔥 be a big help to...（對…有很大的幫助）！" },
      { id: "g7a_u6_v18", word: "expert", reading: "/ˋɛkspɝt/", pos: "n.", meaning: "【認識字彙】專家", example: "You really are an animal expert to me.", exampleMeaning: "對我來說，你真是一個動物專家。（課文 Dialogue 結尾原句）", note: "【認識字彙 #18】an animal expert（動物專家）。" },
      { id: "g7a_u6_v19", word: "world", reading: "/wɝld/", pos: "n.", meaning: "世界", example: "In the animal world, some animals can help each other.", exampleMeaning: "在動物世界裡，有些動物能夠互相幫助。（課文 Reading 原句）", note: "【課本單字 #19】in the animal world。" },
      { id: "g7a_u6_v20", word: "example", reading: "/ɪgˋzæmp!/", pos: "n.", meaning: "例子；範例", example: "Here is one example—oxpeckers and zebras.", exampleMeaning: "以下是一個例子——牛椋鳥與斑馬。（課文 Reading 原句）", note: "【課本單字 #20】for example（舉例來說）。" },
      { id: "g7a_u6_v21", word: "bug", reading: "/bʌg/", pos: "n.", meaning: "蟲子；昆蟲", example: "There are many bugs in the zebras' coat, and these bugs are bad for them.", exampleMeaning: "斑馬的毛皮裡有許多蟲子，而這些蟲子對牠們有害。（課文 Reading 原句）", note: "【課本單字 #21】in the zebras' coat。" },
      { id: "g7a_u6_v22", word: "coat", reading: "/kot/", pos: "n.", meaning: "（動物的）毛皮；外套、大衣", example: "There are many bugs in the zebras' coat.", exampleMeaning: "斑馬的毛皮裡有許多蟲子。（課文 Reading 原句）", note: "【課本單字 #22】🔥 一字多義必考：動物的毛皮 (coat)！" },
      { id: "g7a_u6_v23", word: "bad", reading: "/bæd/", pos: "adj.", meaning: "有害的；壞的；不好的", example: "These bugs are bad for them.", exampleMeaning: "這些蟲子對牠們有害。（課文 Reading 原句）", note: "【課本單字 #23】🔥 be bad for...（對…有害）↔ be good for...（對…有益）！" },
      { id: "g7a_u6_v24", word: "luckily", reading: "/ˋlʌkəlɪ/", pos: "adv.", meaning: "幸運地；幸好", example: "Luckily, these bugs are the oxpeckers' food.", exampleMeaning: "幸運的是，這些蟲子是牛椋鳥的食物。（課文 Reading 原句）", note: "【課本單字 #24】lucky (adj.) → 去 y 加 ily = luckily (adv.)。" },
      { id: "g7a_u6_v25", word: "food", reading: "/fud/", pos: "n.", meaning: "食物", example: "Luckily, these bugs are the oxpeckers' food.", exampleMeaning: "幸運的是，這些蟲子是牛椋鳥的食物。", note: "【課本單字 #25】provide food for...（為…提供食物）。" },
      { id: "g7a_u6_v26", word: "clean", reading: "/klin/", pos: "adj. / v.", meaning: "乾淨的 (adj.)；清理 (v.)", example: "The zebras are clean and healthy.", exampleMeaning: "斑馬也變得乾淨又健康。（課文 Reading 原句）", note: "【課本單字 #26】clean up（清除乾淨）。" },
      { id: "g7a_u6_v27", word: "clean up", reading: "/klin ʌp/", pos: "phr.", meaning: "清除；清理乾淨", example: "The oxpeckers can clean up the bugs for the zebras.", exampleMeaning: "牛椋鳥可以幫斑馬清除這些蟲子。（課文 Reading 原句）", note: "【課本片語 #27】clean up A for B（幫 B 清除 A）。" },
      { id: "g7a_u6_v28", word: "provide", reading: "/prəˋvaɪd/", pos: "v.", meaning: "【認識字彙】提供", example: "The zebras can provide food for the oxpeckers.", exampleMeaning: "而斑馬則能為牛椋鳥提供食物。（課文 Reading 原句）", note: "【認識字彙 #28】🔥 provide + 物 + for + 人/動物（為…提供某物）！" },
      { id: "g7a_u6_v29", word: "thanks to", reading: "/θæŋks tu/", pos: "phr.", meaning: "幸虧；多虧了；由於", example: "Thanks to each other's help, the oxpeckers are full and happy, and the zebras are clean and healthy.", exampleMeaning: "多虧了彼此的幫助，牛椋鳥吃得飽足又快樂，而斑馬也變得乾淨又健康。（課文 Reading 結尾原句）", note: "【課本片語 #29】thanks to + 名詞（多虧了…）。" },
      { id: "g7a_u6_v30", word: "full", reading: "/fʊl/", pos: "adj.", meaning: "飽的；滿的", example: "The oxpeckers are full and happy.", exampleMeaning: "牛椋鳥吃得飽足又快樂。（課文 Reading 原句）", note: "【課本單字 #30】相反詞：hungry。" },
      { id: "g7a_u6_v31", word: "healthy", reading: "/ˋhɛlθɪ/", pos: "adj.", meaning: "健康的", example: "And the zebras are clean and healthy.", exampleMeaning: "而斑馬也變得乾淨又健康。（課文 Reading 原句）", note: "【課本單字 #31】health (n.) → healthy (adj.)。" },
      { id: "g7a_u6_v32", word: "That's new to me.", reading: "/ðæts nju tu mi/", pos: "phr.", meaning: "這我是第一次聽說（對我來說很新鮮）。", example: "A: Father elephants are never in the herd.  B: That's new to me. / Good to know.", exampleMeaning: "A：象爸爸從不在象群裡。 B：這我是第一次聽說。／很高興知道這件事。", note: "【課本口語句 #32】Unit 6 Dialogue 必考日常回應句！" },
      { id: "g7a_u6_v33", word: "monkey", reading: "/ˋmʌŋkɪ/", pos: "n.", meaning: "猴子（複數：monkeys）", example: "There are some monkeys in the tree.", exampleMeaning: "樹上有一些猴子。", note: "【Word Bank #33】母音 e + y，複數直接加 s。" },
      { id: "g7a_u6_v34", word: "bear", reading: "/bɛr/", pos: "n.", meaning: "熊", example: "Is there a black bear in the zoo?", exampleMeaning: "動物園裡有一隻黑熊嗎？", note: "【Word Bank #34】polar bear（北極熊）。" },
      { id: "g7a_u6_v35", word: "hippo", reading: "/ˋhɪpo/", pos: "n.", meaning: "河馬（複數：hippos）", example: "There are two big hippos in the water.", exampleMeaning: "水裡有兩隻大河馬。", note: "【Word Bank #35】複數加 s：hippos。" },
      { id: "g7a_u6_v36", word: "kangaroo / koala", reading: "/͵kæŋgəˋru/ /koˋɑlə/", pos: "n.", meaning: "袋鼠 ／ 無尾熊", example: "Kangaroos and koalas are from Australia.", exampleMeaning: "袋鼠和無尾熊來自澳洲。", note: "【Word Bank #36】複數皆直接加 s。" },
      { id: "g7a_u6_v37", word: "horse", reading: "/hɔrs/", pos: "n.", meaning: "馬", example: "There are three horses on the farm.", exampleMeaning: "農場上有三匹馬。", note: "【Word Bank #37】複數：horses。" },
      { id: "g7a_u6_v38", word: "sheep / deer / fish", reading: "/ʃip/ /dɪr/ /fɪʃ/", pos: "n.", meaning: "綿羊 ／ 鹿 ／ 魚（⚠️ 單複數同形！）", example: "There are ten sheep and five deer over there.", exampleMeaning: "那邊有十隻綿羊和五隻鹿。", note: "【Word Bank #38】🔥 單複數同形三寶：複數絕對不加 s！" },
      { id: "g7a_u6_v39", word: "zoo / forest", reading: "/zu/ /ˋfɔrɪst/", pos: "n.", meaning: "動物園 ／ 森林", example: "There are a lot of animals in the forest.", exampleMeaning: "森林裡有許多動物。", note: "【Word Bank #39】in the zoo / in the forest。" },
      { id: "g7a_u6_v40", word: "a lot of", reading: "/ə lɑt ʌv/", pos: "phr.", meaning: "許多的（= lots of = many / much）", example: "There are a lot of bugs in the zebras' coat.", exampleMeaning: "斑馬的毛皮裡有許多蟲子。", note: "【課本片語 #40】a lot of = lots of。" }
    ],
    grammar: [
      {
        id: "g7a_u6_g1",
        title: "1. There is / There are（某處有某物）存在句型與 some / any 規則",
        formula: "There is + 單數名詞... ｜ There are + some/many + 複數名詞... ｜ 否定與疑問改用 any",
        explanation: "Unit 6 課文《In Kenya》完整示範了 There is / There are 的肯定、否定與疑問簡答：",
        examples: [
          { en: "There's a lion over there. / There are some elephants behind the lion. (課文 Dialogue 原句)", zh: "單數 a lion 用 There is (There's)；複數 some elephants 用 There are（不可縮寫）。" },
          { en: "Yuki: Are there any tigers in Africa?  Zac: No, there aren't. Tigers are from Asia. (課文 Dialogue 原句)", zh: "🔥 疑問句用 `Are there any + 複數名詞...?`；簡答必用 `Yes, there are.` 或 `No, there aren't.`（不可答 No, they aren't.）！" }
        ],
        tip: "最大禁忌：英文裡表達「某處有…」絕對沒有 `There have / There has`！"
      },
      {
        id: "g7a_u6_g2",
        title: "2. Unit 6 Reading 四大必考介系詞片語（段考克漏字最愛考！）",
        formula: "be a big help to... ｜ be bad for... ｜ clean up A for B ｜ provide 物 for 人 ｜ thanks to...",
        explanation: "第六課 Reading《Oxpeckers and Zebras》中出現了五個段考必考的介系詞搭配，務必滾瓜爛熟：",
        examples: [
          { en: "1. Oxpeckers are a big help `to` zebras. (對斑馬是很大的幫助 → 用 to)\n2. These bugs are bad `for` them. (對牠們有害 → 用 for)\n3. The oxpeckers can clean up the bugs `for` the zebras. (幫斑馬清除蟲子 → 用 for)\n4. The zebras can provide food `for` the oxpeckers. (為牛椋鳥提供食物 → provide 物 for 人)\n5. `Thanks to` each other's help, the oxpeckers are full and happy. (多虧了彼此的幫助 → Thanks to)", zh: "這五句介系詞 to 與 for 的區別是第三次段考克漏字必考題！" }
        ],
        tip: "口訣：`a big help to`、`Thanks to` 用 `to`；`bad for`、`clean up for`、`provide food for` 都用 `for`！"
      }
    ],
    dialogues: [
      {
        id: "g7a_u6_d1",
        title: "Unit 6 課文 Dialogue 原文：In Kenya (在肯亞看野生動物)",
        context: "課本 Dialogue 完整逐字原文：Zac 與 Yuki 在肯亞觀察獅子、大象家族（象爸爸不在象群裡）、老虎來自亞洲、以及斑馬背上的牛椋鳥。",
        lines: [
          { speaker: "Zac", en: "Look. There's a lion over there.", zh: "妳看。那邊有一隻獅子。" },
          { speaker: "Yuki", en: "Wow. The king of animals.", zh: "哇。萬獸之王。" },
          { speaker: "Zac", en: "There are some elephants behind the lion.", zh: "那隻獅子後面有一些大象。" },
          { speaker: "Yuki", en: "The baby elephants are so cute, and they are playing with their parents.", zh: "大象寶寶好可愛喔，牠們在跟牠們的父母玩耍呢。" },
          { speaker: "Zac", en: "Parents? Not really. Father elephants are never in the herd with their family.", zh: "父母？不是這樣的。大象爸爸從來不會跟牠們的家人生活在同一個象群裡面。" },
          { speaker: "Yuki", en: "That's new to me.", zh: "這我是第一次聽說。" },
          { speaker: "Yuki", en: "Are there any tigers in Africa?", zh: "非洲有任何老虎嗎？" },
          { speaker: "Zac", en: "No, there aren't. Tigers are from Asia.", zh: "不，沒有。老虎來自亞洲。" },
          { speaker: "Yuki", en: "Good to know. Oh, look over there. There are many zebras.", zh: "很高興知道這件事。喔，你看那裡。有許多斑馬。" },
          { speaker: "Zac", en: "They're my favorite animals. So beautiful, right?", zh: "牠們是我最喜歡的動物。牠們很美麗，對吧？" },
          { speaker: "Yuki", en: "Yeah. What's that on the zebra's back?", zh: "是啊。那個在斑馬背上的是什麼？" },
          { speaker: "Zac", en: "An oxpecker. Oxpeckers are a big help to zebras.", zh: "那是一隻牛椋鳥。牛椋鳥對斑馬幫助很大。" },
          { speaker: "Yuki", en: "You really are an animal expert to me.", zh: "對我來說，你真是一個動物專家。" }
        ]
      },
      {
        id: "g7a_u6_d2",
        title: "Unit 6 課文 Reading 原文：Oxpeckers and Zebras (牛椋鳥與斑馬的互利共生)",
        context: "課本 Reading 完整逐字原文：解析動物世界中牛椋鳥與斑馬如何互相幫忙。",
        lines: [
          { speaker: "Reading", en: "In the animal world, some animals can help each other.", zh: "在動物世界裡，有些動物能夠互相幫助。" },
          { speaker: "Reading", en: "Here is one example—oxpeckers and zebras.", zh: "以下是一個例子——牛椋鳥與斑馬。" },
          { speaker: "Reading", en: "There are many bugs in the zebras' coat, and these bugs are bad for them.", zh: "斑馬的毛皮裡有許多蟲子，而這些蟲子對牠們有害。" },
          { speaker: "Reading", en: "Luckily, these bugs are the oxpeckers' food.", zh: "幸運的是，這些蟲子是牛椋鳥的食物。" },
          { speaker: "Reading", en: "The oxpeckers can clean up the bugs for the zebras, and the zebras can provide food for the oxpeckers.", zh: "牛椋鳥可以幫斑馬清除這些蟲子，而斑馬則能為牛椋鳥提供食物。" },
          { speaker: "Reading", en: "Thanks to each other's help, the oxpeckers are full and happy, and the zebras are clean and healthy.", zh: "多虧了彼此的幫助，牛椋鳥吃得飽足又快樂，而斑馬也變得乾淨又健康。" }
        ]
      }
    ],
    quizzes: [
      {
        id: "g7a_u6_q1",
        type: "choice",
        question: "【課文 Reading 真題】There are many bugs in the zebras' ______, and these bugs are bad ______ them.",
        audioText: "There are many bugs in the zebras' coat, and these bugs are bad for them.",
        options: ["coat ; for", "coat ; to", "back ; with", "herd ; for"],
        answer: 0,
        explanation: "Unit 6 Reading 原句：in the zebras' coat（在斑馬的毛皮裡）；be bad for them（對牠們有害，介系詞用 for）。"
      },
      {
        id: "g7a_u6_q2",
        type: "choice",
        question: "【課文 Reading 真題】The oxpeckers can clean ______ the bugs for the zebras, and the zebras can provide food ______ the oxpeckers.",
        audioText: "The oxpeckers can clean up the bugs for the zebras, and the zebras can provide food for the oxpeckers.",
        options: ["up ; for", "off ; to", "up ; with", "out ; of"],
        answer: 0,
        explanation: "Unit 6 Reading 原句：clean up the bugs（清除蟲子）；provide food for the oxpeckers（為牛椋鳥提供食物）。"
      },
      {
        id: "g7a_u6_q3",
        type: "choice",
        question: "【課文 Dialogue 真題】Oxpeckers are a big help ______ zebras. ______ each other's help, they are happy and healthy.",
        audioText: "Oxpeckers are a big help to zebras. Thanks to each other's help, they are happy and healthy.",
        options: ["to ; Thanks to", "for ; Thank for", "to ; Thank to", "with ; Thanks for"],
        answer: 0,
        explanation: "be a big help to...（對…有很大的幫助）；Thanks to...（多虧了…）。"
      },
      {
        id: "g7a_u6_q4",
        type: "unscramble",
        question: "請重組課文 Dialogue 原句：「牛椋鳥對斑馬幫助很大。」",
        audioText: "Oxpeckers are a big help to zebras.",
        words: ["Oxpeckers", "are", "a", "big", "help", "to", "zebras."],
        answer: "Oxpeckers are a big help to zebras.",
        explanation: "課文原句：Oxpeckers are a big help to zebras."
      }
    ]
  },

  // ==========================================================================
  // Review 3: 第三次段考與全冊總複習 (Unit 5 ~ Unit 6 & 全冊統整)
  // ==========================================================================
  {
    id: "g7a_r3",
    code: "Review 3",
    title: "Review 3：第三次段考與全冊總複習 (U5 ~ U6 & 全冊)",
    subtitle: "第三次段考高頻片語、四大時間問句與 There is/are 期末滿分大滿貫",
    badgeColor: "#dc2626",
    vocab: [
      { id: "g7a_r3_v1", word: "be thankful for...", reading: "/bi ˋθæŋkfəl fɔr/", pos: "phr.", meaning: "對…心存感恩", example: "I'm thankful for our family's handsome cook.", exampleMeaning: "我要感謝我們家的帥氣主廚。", note: "Unit 5 Dialogue 必考片語。" },
      { id: "g7a_r3_v2", word: "go around the table", reading: "/go əˋraʊnd ðə ˋteb!/", pos: "phr.", meaning: "繞著餐桌（依序輪流）", example: "Let's go around the table and give our thanks.", exampleMeaning: "我們來繞著餐桌依序表達感謝吧。", note: "Unit 5 Dialogue 必考片語。" },
      { id: "g7a_r3_v3", word: "up and down", reading: "/ʌp ænd daʊn/", pos: "phr.", meaning: "上上下下", example: "Ruby the rabbit is jumping up and down.", exampleMeaning: "茹比兔正在跳上跳下。", note: "Unit 5 Reading 必考片語。" },
      { id: "g7a_r3_v4", word: "be a big help to...", reading: "/bi ə bɪg hɛlp tu/", pos: "phr.", meaning: "對…有很大的幫助", example: "Oxpeckers are a big help to zebras.", exampleMeaning: "牛椋鳥對斑馬幫助很大。", note: "Unit 6 Dialogue 必考片語（介系詞用 to）。" },
      { id: "g7a_r3_v5", word: "be bad for...", reading: "/bi bæd fɔr/", pos: "phr.", meaning: "對…有害", example: "These bugs are bad for them.", exampleMeaning: "這些蟲子對牠們有害。", note: "Unit 6 Reading 必考片語（相反：be good for）。" },
      { id: "g7a_r3_v6", word: "provide ... for ...", reading: "/prəˋvaɪd fɔr/", pos: "phr.", meaning: "為（某對象）提供（某物）", example: "The zebras can provide food for the oxpeckers.", exampleMeaning: "斑馬能為牛椋鳥提供食物。", note: "provide + 物 + for + 對象。" },
      { id: "g7a_r3_v7", word: "thanks to", reading: "/θæŋks tu/", pos: "phr.", meaning: "多虧了；幸虧", example: "Thanks to each other's help, the zebras are clean and healthy.", exampleMeaning: "多虧了彼此的幫助，斑馬變得乾淨又健康。", note: "Thanks 必有 s，後接介系詞 to。" },
      { id: "g7a_r3_v8", word: "Not really.", reading: "/nɑt ˋrɪəlɪ/", pos: "phr.", meaning: "不盡然；並不是這樣的。", example: "A: They are playing with their parents.  B: Parents? Not really.", exampleMeaning: "A：牠們正跟父母玩耍。 B：父母？不是這樣的。", note: "Unit 6 Dialogue 口語委婉否定。" },
      { id: "g7a_r3_v9", word: "Good to know.", reading: "/gʊd tu no/", pos: "phr.", meaning: "很高興知道這件事（長知識了）。", example: "A: Tigers are from Asia.  B: Good to know.", exampleMeaning: "A：老虎來自亞洲。 B：很高興知道這件事。", note: "Unit 6 Dialogue 必考口語回應。" },
      { id: "g7a_r3_v10", word: "the day before...", reading: "/ðə de bɪˋfɔr/", pos: "phr.", meaning: "在…的前一天", example: "It's the day before Thanksgiving.", exampleMeaning: "在感恩節的前一天。", note: "Unit 5 Dialogue 核心時間表達。" }
    ],
    grammar: [
      {
        id: "g7a_r3_g1",
        title: "【第三次段考與全冊統整】四大時間疑問句 ＆ 介系詞總整理",
        formula: "What time (幾點) ｜ What day (星期幾) ｜ What's the date (幾月幾號) ｜ When (何時)",
        explanation: "期末考將 Unit 4、Unit 5、Unit 6 全部融合，請牢記各課課文原句的介系詞搭配：",
        examples: [
          { en: "• on Saturday / on November twenty-eighth / on that day / on the fourth Thursday of November / on the night of Thanksgiving\n• in November / in Africa / in Asia / in the mud / in the zebras' coat / in the herd\n• at 7 p.m. / at six o'clock / at school / at night", zh: "掌握 in / on / at 的課文原句搭配，期末段考介系詞大題輕鬆拿滿分！" }
        ],
        tip: "看到 `______ the night of Thanksgiving` 選 `On`；看到 `______ the zebras' coat` 選 `in`；看到 `______ the zebra's back` 選 `on`！"
      }
    ],
    dialogues: [
      {
        id: "g7a_r3_d1",
        title: "Review 3 期末綜合閱讀：聖誕夜的動物常識大考驗",
        context: "整合 Unit 5 聖誕晚餐與 Unit 6 非洲野生動物。",
        lines: [
          { speaker: "Yuki", en: "Jamie, what's the date today? It's December twenty-fourth—Christmas Eve!", zh: "潔米，今天是幾號？今天是十二月二十四號——聖誕夜！" },
          { speaker: "Jamie", en: "Yes! On the night of Christmas Eve, we are having a big dinner and reading a book about animals in Kenya.", zh: "對呀！在聖誕夜當晚，我們正在吃大餐，並閱讀一本關於肯亞動物的書。" },
          { speaker: "Yuki", en: "Look at this page: 'Thanks to each other's help, the oxpeckers are full and happy, and the zebras are clean and healthy.'", zh: "看看這一頁：『多虧了彼此的幫助，牛椋鳥吃得飽足又快樂，而斑馬也變得乾淨又健康。』" },
          { speaker: "Kim", en: "Thank goodness! I am full and happy now, too, because of the Christmas dinner!", zh: "謝天謝地！因為這頓聖誕大餐，我現在也是又飽又開心！" }
        ]
      }
    ],
    quizzes: [
      {
        id: "g7a_r3_q1",
        type: "choice",
        question: "【期末大滿貫】______ each other's help, the oxpeckers are full and happy, and the zebras are clean and ______.",
        audioText: "Thanks to each other's help, the oxpeckers are full and happy, and the zebras are clean and healthy.",
        options: ["Thanks to ; healthy", "Thank to ; health", "Thanks for ; healthy", "Thank goodness ; nervous"],
        answer: 0,
        explanation: "Unit 6 Reading 結尾原句：Thanks to each other's help... and the zebras are clean and healthy."
      },
      {
        id: "g7a_r3_q2",
        type: "choice",
        question: "【期末大滿貫】A: Father elephants are never ______ the herd with their family.  B: Really? That's new ______ me!",
        audioText: "Father elephants are never in the herd with their family. Really? That's new to me!",
        options: ["in ; to", "on ; for", "at ; to", "in ; with"],
        answer: 0,
        explanation: "Unit 6 Dialogue 原句：in the herd（在象群裡）；That's new to me.（這我是第一次聽說，介系詞用 to）。"
      }
    ]
  }
);
