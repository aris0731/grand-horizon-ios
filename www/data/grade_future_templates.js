// ============================================================================
// 後續年級與學期擴充資料庫（7下、8上、8下、9上、9下 預載框架與核心預習單元）
// 設計目的：保留並支援未來隨時擴充新學期、新年級、新單元或透過 UI / JSON / AI 匯入
// ============================================================================

window.GRADE_FUTURE_TEMPLATES = [
  // ==========================================================================
  // 7年級下 (1下) - 翰林 i 英語（1下）預載核心單元
  // ==========================================================================
  {
    id: "g7b",
    gradeNumber: 7,
    semester: "下學期",
    code: "7年級下 (1下)",
    title: "翰林 i 英語（1下）銜接與擴充課程",
    publisher: "翰林出版",
    referenceUrl: "https://books.hanlin.com.tw/",
    description: "國一下學期核心課程（可隨時透過「年級與課程管理」新增單元、匯入教材包或 AI 自動生成完整單元）。",
    badgeColor: "#0284c7",
    units: [
      {
        id: "g7b_u1",
        code: "Unit 1",
        title: "Do You Play Sports? (運動習慣與一般動詞現在式)",
        subtitle: "助動詞 do / does 問答、一般動詞現在簡單式（第三人稱單數 +s/+es/+ies）",
        badgeColor: "#0284c7",
        vocab: [
          {
            id: "g7b_u1_v1",
            word: "sport",
            reading: "/spɔrt/",
            pos: "n.",
            meaning: "運動",
            example: "What sports do you like? I like basketball and tennis.",
            exampleMeaning: "你喜歡什麼運動？我喜歡籃球和網球。",
            note: "play sports（做運動）。"
          },
          {
            id: "g7b_u1_v2",
            word: "practice",
            reading: "/ˋpræktɪs/",
            pos: "v. / n.",
            meaning: "練習",
            example: "Zac practices baseball every day.",
            exampleMeaning: "柴克每天練習棒球。",
            note: "第三人稱單數加 s：practices。"
          },
          {
            id: "g7b_u1_v3",
            word: "exercise",
            reading: "/ˋɛksɚ͵saɪz/",
            pos: "v. / n.",
            meaning: "運動；鍛鍊；習題",
            example: "My grandparents exercise in the park every morning.",
            exampleMeaning: "我的爺爺奶奶每天早上在公園運動。",
            note: "do exercise（做運動，不可數）。"
          },
          {
            id: "g7b_u1_v4",
            word: "badminton",
            reading: "/ˋbædmɪntən/",
            pos: "n.",
            meaning: "羽毛球",
            example: "Does your sister play badminton on weekends?",
            exampleMeaning: "你姊姊週末打羽毛球嗎？",
            note: "球類運動前面不加 the：play badminton / basketball / baseball。"
          },
          {
            id: "g7b_u1_v5",
            word: "guitar",
            reading: "/gɪˋtɑr/",
            pos: "n.",
            meaning: "吉他",
            example: "Leo plays the guitar very well.",
            exampleMeaning: "里歐吉他彈得非常好。",
            note: "⚠️ 樂器名稱前面一定要加定冠詞 `the`：play the guitar / play the piano！"
          }
        ],
        grammar: [
          {
            id: "g7b_u1_g1",
            title: "1. 一般動詞現在簡單式與助動詞 do / does",
            formula: "I/You/We/They + 原形V (否定 don't V) ｜ He/She/It + V-s/es/ies (否定 doesn't + 原形V)",
            explanation: "現在簡單式用來表示「日常習慣、事實或真理」。當主詞是第三人稱單數 (He/She/It) 時，肯定句的一般動詞要加 s / es / ies；但一旦出現助動詞 `does` 或 `doesn't`，後面的動詞必須立刻打回「原形」！",
            examples: [
              { en: "He plays basketball every day. → He doesn't play basketball every day.", zh: "助動詞 doesn't 後面動詞恢復原形 play。" },
              { en: "Q: Does Emi like music?  A: Yes, she does. / No, she doesn't.", zh: "用 Do/Does 問，就用 do/does 簡答（不可用 is/are 回答）。" }
            ],
            tip: "1下段考鐵則：一般動詞與 Be 動詞不可直接連用（❌ Are you like sports? → ✅ Do you like sports?）！"
          }
        ],
        dialogues: [
          {
            id: "g7b_u1_d1",
            title: "7下 Unit 1 課文預覽：下課後的社團時光",
            context: "新學期開始，Zac 與 Max 討論放學後的運動習慣。",
            lines: [
              { speaker: "Zac", en: "Max, do you play basketball after school?", zh: "麥克斯，你放學後會打籃球嗎？" },
              { speaker: "Max", en: "Yes, I do. I play basketball with Leo every Wednesday. What about you?", zh: "會呀。我每週三都跟里歐一起打籃球。那你呢？" },
              { speaker: "Zac", en: "I don't play basketball, but I swim and play the guitar in the music club!", zh: "我不打籃球，但我游泳，而且在音樂社彈吉他！" }
            ]
          }
        ],
        quizzes: [
          {
            id: "g7b_u1_q1",
            type: "choice",
            question: "A: ______ your brother play the piano?  B: No, he ______, but he plays the guitar.",
            audioText: "Does your brother play the piano? No, he doesn't, but he plays the guitar.",
            options: ["Does ; doesn't", "Do ; don't", "Is ; isn't", "Can ; doesn't"],
            answer: 0,
            explanation: "一般動詞 play 的疑問句需借用助動詞，主詞 your brother 為第三人稱單數，故用 Does 與 doesn't。"
          },
          {
            id: "g7b_u1_q2",
            type: "unscramble",
            question: "請重組句子：「她每天早上在公園運動。」",
            audioText: "She exercises in the park every morning.",
            words: ["She", "exercises", "in", "the", "park", "every", "morning."],
            answer: "She exercises in the park every morning.",
            explanation: "第三人稱單數主詞 She + 動詞加 s (exercises) + 地點 in the park + 時間 every morning."
          }
        ]
      },
      {
        id: "g7b_u2",
        code: "Unit 2",
        title: "How Often Do You Brush Your Teeth? (頻率副詞)",
        subtitle: "頻率副詞 (always / usually / often / sometimes / seldom / never) 位置與 How often 問句",
        badgeColor: "#0d9488",
        vocab: [
          {
            id: "g7b_u2_v1",
            word: "always",
            reading: "/ˋɔlwez/",
            pos: "adv.",
            meaning: "總是（100%）",
            example: "My father is always busy on Mondays.",
            exampleMeaning: "我爸爸在星期一總是很忙。",
            note: "頻率副詞位置口訣：「Be 後、動前」（在 Be 動詞之後、一般動詞之前）！"
          },
          {
            id: "g7b_u2_v2",
            word: "usually",
            reading: "/ˋjuʒʊəlɪ/",
            pos: "adv.",
            meaning: "通常（80~90%）",
            example: "I usually walk to school with my sister.",
            exampleMeaning: "我通常和妹妹一起走路去上學。",
            note: "置於一般動詞 walk 之前。"
          },
          {
            id: "g7b_u2_v3",
            word: "sometimes",
            reading: "/ˋsʌmtaɪmz/",
            pos: "adv.",
            meaning: "有時候（40~50%）",
            example: "Sometimes we eat dinner at a restaurant.",
            exampleMeaning: "有時候我們在餐廳吃晚餐。",
            note: "注意字尾有 s (sometimes) 表示「有時候」；無 s (sometime) 表示「某個時間」。"
          },
          {
            id: "g7b_u2_v4",
            word: "never",
            reading: "/ˋnɛvɚ/",
            pos: "adv.",
            meaning: "從不；絕不（0%）",
            example: "Judy is never late for school.",
            exampleMeaning: "茱蒂上學從不遲到。",
            note: "never 本身具有否定意味，不可再與 not 連用！"
          },
          {
            id: "g7b_u2_v5",
            word: "twice",
            reading: "/twaɪs/",
            pos: "adv.",
            meaning: "兩次",
            example: "I brush my teeth twice a day.",
            exampleMeaning: "我一天刷牙兩次。",
            note: "一次：once；兩次：twice；三次以上：three times。"
          }
        ],
        grammar: [
          {
            id: "g7b_u2_g1",
            title: "1. 頻率副詞位置黃金口訣：「Be 動詞後、一般動詞前、簡答放助動詞/Be動詞前」",
            formula: "主詞 + be + 頻率副詞 ｜ 主詞 + 頻率副詞 + 一般動詞 ｜ 簡答：Yes, I always do / am.",
            explanation: "頻率副詞用來表達某動作發生的頻率高低（always > usually > often > sometimes > seldom > never）。詢問頻率使用疑問詞 `How often...?`（多久一次？）。",
            examples: [
              { en: "He is always happy. vs. He always helps his friends.", zh: "在 is 後面 (is always)；在一般動詞 helps 前面 (always helps)！" },
              { en: "Q: How often do you clean your room?  A: Once a week. (一週一次)", zh: "詢問頻率用 How often。" }
            ],
            tip: "簡答陷阱：A: Is he often late? B: No, he never is.（簡答時頻率副詞要放在 Be 動詞或 do/does 的「前面」！）"
          }
        ],
        dialogues: [
          {
            id: "g7b_u2_d1",
            title: "7下 Unit 2 課文預覽：健康生活好習慣",
            context: "校護阿姨詢問同學們的日常作息與運動頻率。",
            lines: [
              { speaker: "Nurse", en: "Leo, how often do you exercise?", zh: "里歐，你多久運動一次？" },
              { speaker: "Leo", en: "I usually exercise three times a week. I always play basketball on weekends.", zh: "我通常一週運動三次。我週末總是會打籃球。" }
            ]
          }
        ],
        quizzes: [
          {
            id: "g7b_u2_q1",
            type: "choice",
            question: "Mr. Wang ______ late for work. He ______ gets to the office early.",
            audioText: "Mr. Wang is never late for work. He always gets to the office early.",
            options: ["is never ; always", "never is ; always", "is never ; is always", "doesn't ; always"],
            answer: 0,
            explanation: "late 是形容詞，需搭配 Be 動詞，頻率副詞放 Be 動詞後 (is never)；gets 是普通動詞，頻率副詞放一般動詞前 (always gets)。"
          }
        ]
      },
      {
        id: "g7b_u3",
        code: "Unit 3",
        title: "How Much Is the Cake? (飲食、數量與過去式預覽)",
        subtitle: "可數與不可數名詞、How many vs. How much、過去式 was / were 銜接",
        badgeColor: "#ea580c",
        vocab: [
          {
            id: "g7b_u3_v1",
            word: "water",
            reading: "/ˋwɔtɚ/",
            pos: "n.",
            meaning: "水（不可數名詞）",
            example: "How much water do you drink every day?",
            exampleMeaning: "你每天喝多少水？",
            note: "不可數名詞不加 s，詢問數量用 How much；計量單位：a glass / bottle of water。"
          },
          {
            id: "g7b_u3_v2",
            word: "money",
            reading: "/ˋmʌnɪ/",
            pos: "n.",
            meaning: "錢；金錢（不可數名詞）",
            example: "How much money is there in the box?",
            exampleMeaning: "盒子裡有多少錢？",
            note: "⚠️ money 是不可數名詞（用 How much money）；但 dollar（元）是可數名詞（用 How many dollars）！"
          },
          {
            id: "g7b_u3_v3",
            word: "yesterday",
            reading: "/ˋjɛstɚ͵de/",
            pos: "n. / adv.",
            meaning: "昨天",
            example: "Where were you yesterday afternoon?",
            exampleMeaning: "你昨天下午在哪裡？",
            note: "過去時間副詞，搭配過去式動詞（am/is → was；are → were）。"
          }
        ],
        grammar: [
          {
            id: "g7b_u3_g1",
            title: "1. How many（接複數可數名詞）vs. How much（接不可數名詞或問價錢）",
            formula: "How many + 複數可數名詞 + are there / do you need? ｜ How much + 不可數名詞 + is there / do you need?",
            explanation: "詢問數量「有多少」時，先判斷名詞可數或不可數！此外，`How much is/are + 物品?` 也是詢問「多少錢（價格）」的標準句型。",
            examples: [
              { en: "How many apples do you want? vs. How much juice do you want?", zh: "apples 可數用 How many；juice（果汁）不可數用 How much。" },
              { en: "How much is this watch? It is five hundred dollars.", zh: "詢問價格用 How much。" }
            ],
            tip: "不可數名詞視為「單數」，搭配 is / was / much / a little（絕不可加 a/an 或 s）！"
          }
        ],
        dialogues: [
          {
            id: "g7b_u3_d1",
            title: "7下 Unit 3 課文預覽：園遊會點餐趣",
            context: "學校園遊會上，Emi 與 Zac 正在購買飲料與點心。",
            lines: [
              { speaker: "Emi", en: "Excuse me, how much is a cup of apple juice?", zh: "不好意思，請問一杯蘋果汁多少錢？" },
              { speaker: "Clerk", en: "It is forty dollars. How many cups do you need?", zh: "一杯四十元。請問妳需要幾杯呢？" },
              { speaker: "Emi", en: "Two cups, please. Here is eighty dollars!", zh: "請給我兩杯。這裡是八十元！" }
            ]
          }
        ],
        quizzes: [
          {
            id: "g7b_u3_q1",
            type: "choice",
            question: "A: ______ milk do we need for the cake?  B: Two glasses of milk.",
            audioText: "How much milk do we need for the cake? Two glasses of milk.",
            options: ["How much", "How many", "How old", "How often"],
            answer: 0,
            explanation: "milk（牛奶）為不可數名詞，詢問數量必須使用 How much。"
          }
        ]
      }
    ]
  },

  // ==========================================================================
  // 8年級上 (2上) - 翰林 i 英語（2上）擴充預留框架
  // ==========================================================================
  {
    id: "g8a",
    gradeNumber: 8,
    semester: "上學期",
    code: "8年級上 (2上)",
    title: "翰林 i 英語（2上）進階擴充課程",
    publisher: "翰林出版",
    referenceUrl: "https://books.hanlin.com.tw/",
    description: "國二上學期核心課程：過去簡單式、過去進行式、連接詞 when/while/because/so、不定詞 to V 與動名詞 V-ing、未來式。可隨時新增單元或透過 AI 擴充。",
    badgeColor: "#059669",
    units: [
      {
        id: "g8a_u1",
        code: "Unit 1",
        title: "What Did You Do Last Weekend? (過去式與時間連接詞)",
        subtitle: "規則與不規則過去式動詞、助動詞 did、when / before / after 時間副詞子句",
        badgeColor: "#059669",
        vocab: [
          {
            id: "g8a_u1_v1",
            word: "vacation",
            reading: "/veˋkeʃən/",
            pos: "n.",
            meaning: "假期；休假",
            example: "How was your summer vacation?",
            exampleMeaning: "你的暑假過得如何？",
            note: "winter vacation（寒假）、on vacation（在度假中）。"
          },
          {
            id: "g8a_u1_v2",
            word: "visit",
            reading: "/ˋvɪzɪt/",
            pos: "v. / n.",
            meaning: "拜訪；參觀（過去式：visited）",
            example: "We visited our grandparents last Sunday.",
            exampleMeaning: "我們上週日去拜訪了爺爺奶奶。",
            note: "規則過去式直接加 -ed。"
          },
          {
            id: "g8a_u1_v3",
            word: "experience",
            reading: "/ɪkˋspɪrɪəns/",
            pos: "n. / v.",
            meaning: "經驗（可數：一次經歷；不可數：經驗）",
            example: "It was a special experience for me.",
            exampleMeaning: "那對我而言是一次特別的經歷。",
            note: "國二高頻核心單字。"
          }
        ],
        grammar: [
          {
            id: "g8a_u1_g1",
            title: "1. 一般動詞過去簡單式與助動詞 did / didn't",
            formula: "肯定：主詞 + 過去式動詞 (V-ed / 不規則)... ｜ 否定：主詞 + didn't + 原形V... ｜ 疑問：Did + 主詞 + 原形V...?",
            explanation: "描述過去特定時間發生的動作使用過去簡單式。不論主詞是第幾人稱，過去式動詞長相都一樣；且一旦出現 `did / didn't`，後面的動詞一律恢復「原形」！",
            examples: [
              { en: "I went (go 的過去式) to the zoo yesterday. → I didn't go to the zoo yesterday.", zh: "肯定句用不規則過去式 went；否定句用 didn't + 原形 go。" }
            ],
            tip: "可隨時在「📚 年級與課程管理」中為 8年級上 新增更多課本單元或匯入題庫！"
          }
        ],
        dialogues: [
          {
            id: "g8a_u1_d1",
            title: "8上 Unit 1 課文預覽：美好的暑假回憶",
            context: "升上八年級開學日，同學們分享暑假去哪裡旅行。",
            lines: [
              { speaker: "Zac", en: "Hi, Emi! Where did you go during the summer vacation?", zh: "嗨，艾咪！妳暑假期間去了哪裡？" },
              { speaker: "Emi", en: "I visited Tainan with my family. We ate a lot of delicious food there!", zh: "我和家人去造訪了台南。我們在那裡吃了好多美味的食物！" }
            ]
          }
        ],
        quizzes: [
          {
            id: "g8a_u1_q1",
            type: "choice",
            question: "A: Did you ______ the science museum yesterday?  B: Yes, I ______ there with Leo.",
            audioText: "Did you visit the science museum yesterday? Yes, I went there with Leo.",
            options: ["visit ; went", "visited ; went", "visit ; go", "visited ; go"],
            answer: 0,
            explanation: "第一格前面有助動詞 Did，故填原形動詞 visit；第二格為過去事實肯定句，填 go 的過去式 went。"
          }
        ]
      }
    ]
  },

  // ==========================================================================
  // 8年級下 (2下) - 翰林 i 英語（2下）擴充預留框架
  // ==========================================================================
  {
    id: "g8b",
    gradeNumber: 8,
    semester: "下學期",
    code: "8年級下 (2下)",
    title: "翰林 i 英語（2下）進階擴充課程",
    publisher: "翰林出版",
    referenceUrl: "https://books.hanlin.com.tw/",
    description: "國二下學期核心課程：形容詞與副詞比較級/最高級、連綴動詞與感官動詞、反身代名詞、不定代名詞 (one of / both / all)、從屬連接詞 (if / although)。",
    badgeColor: "#d97706",
    units: [
      {
        id: "g8b_u1",
        code: "Unit 1",
        title: "This Box Is Bigger than That One (比較級與最高級)",
        subtitle: "形容詞比較級 (-er / more ... than) 與最高級 (the -est / the most ...)",
        badgeColor: "#d97706",
        vocab: [
          {
            id: "g8b_u1_v1",
            word: "comfortable",
            reading: "/ˋkʌmfɚtəb!/",
            pos: "adj.",
            meaning: "舒適的；舒服的",
            example: "This sofa is more comfortable than that chair.",
            exampleMeaning: "這張沙發比那張椅子更舒適。",
            note: "三音節以上長形容詞，比較級在前面加 more，最高級加 the most。"
          },
          {
            id: "g8b_u1_v2",
            word: "expensive",
            reading: "/ɪkˋspɛnsɪv/",
            pos: "adj.",
            meaning: "昂貴的",
            example: "This is the most expensive watch in the store.",
            exampleMeaning: "這是店裡最昂貴的手錶。",
            note: "相反詞：cheap（便宜的）。"
          }
        ],
        grammar: [
          {
            id: "g8b_u1_g1",
            title: "1. 形容詞比較級 (A vs. B) 與最高級 (三者以上)",
            formula: "比較級：A + be + 比較級 (-er / more adj.) + than + B ｜ 最高級：主詞 + be + the + 最高級 (-est / most adj.) + in/of...",
            explanation: "兩者比較高低時用「比較級 + than」；三者或三者以上之中最…時用「the + 最高級」。",
            examples: [
              { en: "Elephants are bigger and heavier than zebras.", zh: "大象比斑馬更大且更重。（big → bigger；heavy → heavier）" },
              { en: "不規則變化必背：good/well → better → best ｜ bad → worse → worst ｜ many/much → more → most", zh: "比較級前可用 much / even / a lot 修飾（如 much bigger 大得多），但絕不可用 very 修飾比較級！" }
            ],
            tip: "可隨時在「📚 年級與課程管理」中為 8年級下 新增更多課本單元！"
          }
        ],
        dialogues: [
          {
            id: "g8b_u1_d1",
            title: "8下 Unit 1 課文預覽：挑選最棒的背包",
            context: "在百貨公司比較兩款不同尺寸與價格的背包。",
            lines: [
              { speaker: "Max", en: "Which bag do you like, the blue one or the black one?", zh: "你喜歡哪一個包包，藍色的還是黑色的？" },
              { speaker: "Zac", en: "I like the blue one. It is lighter and cheaper than the black one!", zh: "我喜歡藍色的那個。它比黑色的更輕也更便宜！" }
            ]
          }
        ],
        quizzes: [
          {
            id: "g8b_u1_q1",
            type: "choice",
            question: "Taipei 101 is ______ building in Taiwan.",
            audioText: "Taipei 101 is the tallest building in Taiwan.",
            options: ["the tallest", "taller", "tallest", "the most tall"],
            answer: 0,
            explanation: "後面有範圍 in Taiwan（在台灣所有建築之中），需用最高級 the tallest。"
          }
        ]
      }
    ]
  },

  // ==========================================================================
  // 9年級上 (3上) & 9年級下 (3下) - 翰林 i 英語（3上/3下）擴充預留框架
  // ==========================================================================
  {
    id: "g9a",
    gradeNumber: 9,
    semester: "上學期",
    code: "9年級上 (3上)",
    title: "翰林 i 英語（3上）進階擴充課程",
    publisher: "翰林出版",
    referenceUrl: "https://books.hanlin.com.tw/",
    description: "國三上學期核心課程：現在完成式 (have/has + p.p.)、被動語態 (be + p.p.)、間接問句、關係子句 (who / which / that)。",
    badgeColor: "#ea580c",
    units: [
      {
        id: "g9a_u1",
        code: "Unit 1",
        title: "Have You Ever Been to Tainan? (現在完成式)",
        subtitle: "have / has + 過去分詞 (p.p.)、since 與 for、already / yet / ever / never",
        badgeColor: "#ea580c",
        vocab: [
          {
            id: "g9a_u1_v1",
            word: "since",
            reading: "/sɪns/",
            pos: "prep. / conj.",
            meaning: "自從…以來（後接過去時間點或過去式子句）",
            example: "We have lived here since 2020.",
            exampleMeaning: "我們自從 2020 年以來就住在這裡了。",
            note: "since + 過去起點；for + 一段時間（如 for six years）。"
          },
          {
            id: "g9a_u1_v2",
            word: "abroad",
            reading: "/əˋbrɔd/",
            pos: "adv.",
            meaning: "在國外；到國外",
            example: "Have you ever traveled abroad?",
            exampleMeaning: "你曾經出國旅遊過嗎？",
            note: "go abroad（出國，前面不加 to）。"
          }
        ],
        grammar: [
          {
            id: "g9a_u1_g1",
            title: "1. 現在完成式 (have / has + p.p.) 三大用法",
            formula: "主詞 + have / has + p.p. (過去分詞) + since + 過去時間點 / for + 一段時間",
            explanation: "現在完成式用來表達：(1) 從過去持續到現在的動作或狀態（搭配 since / for）；(2) 過去到現在曾經有過的經驗（搭配 ever / never / once / twice）；(3) 剛剛已經完成的動作（搭配 just / already / yet）。",
            examples: [
              { en: "has been to（曾經去過某地，已回來）vs. has gone to（已經去某地了，人還沒回來）", zh: "國三段考與會考最常考的比較題！" }
            ],
            tip: "可隨時在「📚 年級與課程管理」中為 9年級上 新增更多課本單元！"
          }
        ],
        dialogues: [
          {
            id: "g9a_u1_d1",
            title: "9上 Unit 1 課文預覽：難忘的旅行經驗",
            context: "分享曾經去過的地方與生活經驗。",
            lines: [
              { speaker: "Judy", en: "Have you ever been to Japan, Leo?", zh: "里歐，你曾經去過日本嗎？" },
              { speaker: "Leo", en: "Yes, I have been there twice! How about you?", zh: "有喔，我去過那裡兩次了！那妳呢？" }
            ]
          }
        ],
        quizzes: [
          {
            id: "g9a_u1_q1",
            type: "choice",
            question: "Mr. Lin ______ English at our school for ten years.",
            audioText: "Mr. Lin has taught English at our school for ten years.",
            options: ["has taught", "taught", "is teaching", "teaches"],
            answer: 0,
            explanation: "句尾有 for ten years（持續十年之久），需搭配現在完成式 has + p.p. (taught)。"
          }
        ]
      }
    ]
  },

  {
    id: "g9b",
    gradeNumber: 9,
    semester: "下學期",
    code: "9年級下 (3下)",
    title: "翰林 i 英語（3下）＆國中教育會考總複習",
    publisher: "翰林出版",
    referenceUrl: "https://books.hanlin.com.tw/",
    description: "國三下學期與國中會考 (CAP) 跨冊總複習：整合 7上 ~ 9下 六冊核心單字、文法與長篇素養閱讀題庫。",
    badgeColor: "#e11d48",
    units: [
      {
        id: "g9b_u1",
        code: "CAP Review",
        title: "國中教育會考 A++ 跨冊核心統整",
        subtitle: "六冊時態大統整、附加問句、關係代名詞與長篇素養閱讀策略",
        badgeColor: "#e11d48",
        vocab: [
          {
            id: "g9b_u1_v1",
            word: "environment",
            reading: "/ɪnˋvaɪrənmənt/",
            pos: "n.",
            meaning: "環境",
            example: "We should do our best to protect the environment.",
            exampleMeaning: "我們應該盡全力保護環境。",
            note: "會考閱讀測驗超高頻主題字。"
          },
          {
            id: "g9b_u1_v2",
            word: "knowledge",
            reading: "/ˋnɑlɪdʒ/",
            pos: "n.",
            meaning: "知識（不可數名詞）",
            example: "Reading gives us a lot of knowledge.",
            exampleMeaning: "閱讀帶給我們許多知識。",
            note: "字首 k 不發音。"
          }
        ],
        grammar: [
          {
            id: "g9b_u1_g1",
            title: "1. 國中三年五大核心時態秒殺總表",
            formula: "現在簡單式 (事實習慣) ｜ 現在進行式 (now) ｜ 過去簡單式 (過去時間) ｜ 未來式 (tomorrow/next) ｜ 現在完成式 (since/for)",
            explanation: "會考文法題最核心考點即為「根據上下文時間線索判斷正確時態」：",
            examples: [
              { en: "When I called Leo last night (過去點), he was taking a shower (過去進行).", zh: "過去某時刻正在進行的動作使用 was/were + V-ing。" }
            ],
            tip: "可隨時透過本 App「📚 年級與課程管理」匯入歷屆會考題庫或使用 AI 生成模擬試題！"
          }
        ],
        dialogues: [
          {
            id: "g9b_u1_d1",
            title: "9下 會考素養閱讀：迎向未來的挑戰",
            context: "畢業前夕，師長給九年級同學的祝福。",
            lines: [
              { speaker: "Ms. Lin", en: "You have learned so much over the past three years. Believe in yourselves!", zh: "在過去三年裡你們學到了好多。相信你們自己！" },
              { speaker: "Class", en: "Thank you, Ms. Lin! We are ready for the future!", zh: "謝謝林老師！我們已經為未來做好準備了！" }
            ]
          }
        ],
        quizzes: [
          {
            id: "g9b_u1_q1",
            type: "choice",
            question: "The girl ______ is talking to Ms. Lin is my new classmate.",
            audioText: "The girl who is talking to Ms. Lin is my new classmate.",
            options: ["who", "which", "whose", "whom"],
            answer: 0,
            explanation: "先行詞為人 (The girl)，且在關係子句中當主詞 (is talking)，故關係代名詞選 who（或 that）。"
          }
        ]
      }
    ]
  }
];
