# Anti-slop: português europeu (pt, pt-PT)

Loaded with `seo/banned.md` for `--lang pt`. Add one line per new pattern. Editors: remove or rewrite; never just soften.

## Pass 1: palavras inchadas
revolucionário, inovador (como enchimento), de ponta, de última geração, sem complicações / sem esforço (seamless, effortless), poderoso (como enchimento), incrível, imperdível, definitivo ("o guia definitivo"), completo (como enchimento), desbloquear (unlock), potenciar / empoderar (empower), elevar, alavancar (leverage), otimizar (se não técnico), maximizar, game changer, ecossistema (se não literal), jornada (se não for uma viagem real), panorama (se não literal), mergulhar em, crucial, fundamental / essencial (em série)

## Pass 1: verbos de empresa
implementar (→ fazer, configurar), utilizar (→ usar), garantir (em série; e nunca com "mais barato" na mesma frase), facilitar, potencializar (brasileirismo de marketing)

## Pass 1: ganchos falsos e frases vazias
"Já alguma vez se perguntou…", "E se eu lhe dissesse…", "Está cansado de…", "Procura…?", "no mundo acelerado de hoje", "na era digital", "seja principiante ou experiente", "não procure mais", "não é segredo que", "no final do dia", "sem mais delongas", "vamos ser sinceros", "escusado será dizer", "vale a pena notar que", "Em conclusão", "Para resumir", "Neste artigo vamos", "Como vimos", "Espero que ajude"

## Pass 2: brasileirismos (o texto é pt-PT)
- gerúndio progressivo ("estou procurando") → "estou a procurar"
- "você" repetido como sujeito → omitir ou usar a 3.ª pessoa sem pronome ("Escolha as cidades")
- trem → comboio; passagem (aérea) → bilhete; ônibus → autocarro; celular → telemóvel; aplicativo → app ou aplicação; time → equipa; registrar → registar; "vôo" → voo; "econômico" → económico
- "pegar o voo" → "apanhar o voo"; "Planejar" → "planear"; "planejador" → "planeador"
- ênclise brasileira ("me diga") → "diga-me"

## Pass 2: calques do inglês
- "fazer sentido" está bem; "realizar" por "perceber" (realize) não
- "assumir" por "supor" (assume)
- "eventualmente" por "no fim" (eventually)
- "atualmente" por "na verdade" (actually)
- "suportar" por "ter" uma funcionalidade (support)
- "aplicar para" (apply for) → "candidatar-se a"
- "jogar um papel" → "ter um papel"
- "não se trata de X, trata-se de Y"
- possessivos supérfluos ("abra a sua app no seu telemóvel")
- maiúsculas inglesas nos títulos ("Como Encontrar A Ordem") → só a primeira letra
- "self transfer" deve ser explicado ("escala por conta própria")

## Mecânico (slop-check.py)
- regex: (?i)\bilimitad[oa]s?\b
- regex: (?i)\b(revolucionári[oa]|imperdível|de última geração|sem complicações)\b
- regex: (?i)\b(no mundo acelerado de hoje|na era digital|não procure mais|sem mais delongas|escusado será dizer|vale a pena notar que|em conclusão|neste artigo vamos)\b
- regex: (?i)\b(estou|está|estão|estamos) (procurando|fazendo|viajando|planejando)\b
- regex: (?i)\b(planejar|planejador|aplicativo|celular|ônibus|trem)\b
- regex: (?i)\bgarant\w+ .{0,40}mais barat
