# The Immunity Wars — every factual claim the app makes

**GENERATED FILE — do not edit by hand.** Regenerate with `pnpm medical:review`. A hand edit
here is deleted by the next run, silently ([`FINDINGS.md`](FINDINGS.md) #65). **Reviewer notes
and verdicts belong in [`MEDICAL_REVIEW_GUIDE.md`](MEDICAL_REVIEW_GUIDE.md)**, which is written
by hand and which the generator never touches. What a reviewer receives is the .docx built from
this same data.

Generated 2026-12-26 from `packages/content/src` — pack `immunity-wars-core`, content `1.6.0`, rules `4.3.0`.

**2455 claims.** Game mechanics are deliberately excluded: how a disease behaves on
the board, how many hits it takes, its antigen class, its entry route and the four stat bars are
design decisions rather than medical claims, and are not here to be reviewed. **One exception:**
each card's "Can infect" line is included, labelled as a game simplification, so that a case
where the simplification is actually wrong can still be caught.

Every claim carries a stable id such as `DISEASE/Rabies/Treat`. Quoting the id is enough for a
correction to be found and applied.

---


## Part 1 — The disease cards

Every word of text the app shows on a disease card. **The two fields to check first are Prevent and Treat**: they are the only place the app comes close to saying what a person should do, they are read by children, and a wrong one is the only kind of error here that could matter outside the game. **The last row of each card is different in kind.** "Can infect" lists the organs the GAME lets that disease damage. It is a design simplification, not a claim that the disease affects nothing else. Please flag it only where an organ we list is wrong for that disease, or where an organ that matters for it is missing.


### Influenza

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Influenza/Discovered` | Discovered | Virus isolated 1933; the 1918 pandemic killed ~50 million. |
| `DISEASE/Influenza/Causes` | Causes | Fever, aches, cough; can lead to pneumonia and myocarditis. |
| `DISEASE/Influenza/Found` | Found | Worldwide, in yearly winter waves. |
| `DISEASE/Influenza/Prevent` | Prevent | Annual flu vaccine. It changes because the virus mutates fast. |
| `DISEASE/Influenza/Treat` | Treat | Rest, fluids; antivirals for high-risk patients. |
| `DISEASE/Influenza/Fact` | Card fact | Flu mutates fast. Last year's antibodies may not fit. |
| `DISEASE/Influenza/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Lungs. |

### Common cold

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Common cold/Discovered` | Discovered | Rhinovirus identified in the 1950s. |
| `DISEASE/Common cold/Causes` | Causes | Runny nose, sore throat, sneezing. |
| `DISEASE/Common cold/Found` | Found | Everywhere, all year. |
| `DISEASE/Common cold/Prevent` | Prevent | Handwashing. No vaccine. Over 100 strains. |
| `DISEASE/Common cold/Treat` | Treat | No cure; it passes in about a week. |
| `DISEASE/Common cold/Fact` | Card fact | Over 100 strains; no lasting immunity. |
| `DISEASE/Common cold/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Lungs. |

### COVID-19

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/COVID-19/Discovered` | Discovered | SARS-CoV-2 identified in Wuhan, China, December 2019. |
| `DISEASE/COVID-19/Causes` | Causes | Cough, fever, loss of smell; pneumonia and myocarditis in severe cases. |
| `DISEASE/COVID-19/Found` | Found | Worldwide pandemic from 2020. |
| `DISEASE/COVID-19/Prevent` | Prevent | Vaccination, ventilation, masks during outbreaks. |
| `DISEASE/COVID-19/Treat` | Treat | Supportive care; antivirals for those at risk. |
| `DISEASE/COVID-19/Fact` | Card fact | Can inflame the heart muscle (myocarditis) as well as the lungs. |
| `DISEASE/COVID-19/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Lungs, Heart. |

### RSV

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/RSV/Discovered` | Discovered | Respiratory syncytial virus, discovered 1956. |
| `DISEASE/RSV/Causes` | Causes | Cold-like illness; bronchiolitis and pneumonia in babies. |
| `DISEASE/RSV/Found` | Found | Worldwide, seasonal. |
| `DISEASE/RSV/Prevent` | Prevent | Monoclonal antibodies and a maternal vaccine for infants. |
| `DISEASE/RSV/Treat` | Treat | Supportive care; oxygen if severe. |
| `DISEASE/RSV/Fact` | Card fact | Mild in adults, dangerous for babies. |
| `DISEASE/RSV/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Lungs. |

### Measles

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Measles/Discovered` | Discovered | Vaccine by John Enders, 1963. One of the most contagious viruses known. |
| `DISEASE/Measles/Causes` | Causes | Rash and fever. And IMMUNE AMNESIA: it wipes out your existing immune memory, leaving you open to diseases you had already beaten. |
| `DISEASE/Measles/Found` | Found | Worldwide; resurges wherever vaccination drops. |
| `DISEASE/Measles/Prevent` | Prevent | MMR vaccine. Two doses. |
| `DISEASE/Measles/Treat` | Treat | No antiviral; vitamin A and supportive care. Prevention is everything. |
| `DISEASE/Measles/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Lungs, Brain. |

### Mumps

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Mumps/Discovered` | Discovered | Described by Hippocrates; vaccine 1967. |
| `DISEASE/Mumps/Causes` | Causes | Swollen salivary glands; can inflame the brain and testes. |
| `DISEASE/Mumps/Found` | Found | Worldwide. |
| `DISEASE/Mumps/Prevent` | Prevent | MMR vaccine. |
| `DISEASE/Mumps/Treat` | Treat | Supportive care only. |
| `DISEASE/Mumps/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Brain, Spleen. |

### Rubella

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Rubella/Discovered` | Discovered | Link to birth defects found by Norman Gregg, 1941. |
| `DISEASE/Rubella/Causes` | Causes | Mild rash in children. But devastating to an unborn baby. |
| `DISEASE/Rubella/Found` | Found | Worldwide. |
| `DISEASE/Rubella/Prevent` | Prevent | MMR vaccine, especially before pregnancy. |
| `DISEASE/Rubella/Treat` | Treat | No cure; prevention protects the next generation. |
| `DISEASE/Rubella/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Lungs, Heart. |

### Smallpox

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Smallpox/Discovered` | Discovered | Jenner's cowpox vaccine, 1796. The first vaccine ever made. |
| `DISEASE/Smallpox/Causes` | Causes | Disfiguring pustules; killed around 30% of those infected. |
| `DISEASE/Smallpox/Found` | Found | NOWHERE. Declared eradicated in 1980. The only human disease ever wiped out. |
| `DISEASE/Smallpox/Prevent` | Prevent | Vaccination. The campaign that ended it. |
| `DISEASE/Smallpox/Treat` | Treat | None needed. This card is a trophy: proof that immunology WINS. |
| `DISEASE/Smallpox/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Lungs, Liver. |

### Nipah

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Nipah/Discovered` | Discovered | Identified in Malaysia 1998; outbreaks in Kerala, India (2018, 2023). |
| `DISEASE/Nipah/Causes` | Causes | Brain inflammation; fatal in 40-75% of cases. |
| `DISEASE/Nipah/Found` | Found | South and Southeast Asia; spread by fruit bats. |
| `DISEASE/Nipah/Prevent` | Prevent | Avoid raw date-palm sap; isolate cases. |
| `DISEASE/Nipah/Treat` | Treat | No specific cure. Supportive care. |
| `DISEASE/Nipah/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Brain, Lungs. |

### Hand-foot-and-mouth

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Hand-foot-and-mouth/Discovered` | Discovered | Coxsackievirus, 1950s. |
| `DISEASE/Hand-foot-and-mouth/Causes` | Causes | Blisters on hands, feet and mouth; usually mild in children. |
| `DISEASE/Hand-foot-and-mouth/Found` | Found | Worldwide; most common in children under 5, and spreads fast in playschools. |
| `DISEASE/Hand-foot-and-mouth/Prevent` | Prevent | Handwashing. |
| `DISEASE/Hand-foot-and-mouth/Treat` | Treat | Self-limiting. |
| `DISEASE/Hand-foot-and-mouth/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Lungs, Heart. |

### Chickenpox

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Chickenpox/Discovered` | Discovered | Varicella-zoster; vaccine developed in the 1970s. |
| `DISEASE/Chickenpox/Causes` | Causes | Itchy blisters. Then HIDES IN YOUR NERVES for decades and can return as shingles. |
| `DISEASE/Chickenpox/Found` | Found | Worldwide. |
| `DISEASE/Chickenpox/Prevent` | Prevent | Varicella vaccine. |
| `DISEASE/Chickenpox/Treat` | Treat | Antivirals if severe. |
| `DISEASE/Chickenpox/Fact` | Card fact | Hides in nerves for decades. Returns as shingles. |
| `DISEASE/Chickenpox/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Lungs, Brain. |

### Glandular fever

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Glandular fever/Discovered` | Discovered | Epstein-Barr virus, discovered 1964. |
| `DISEASE/Glandular fever/Causes` | Causes | Fever, sore throat, extreme fatigue, swollen spleen (rupture risk). |
| `DISEASE/Glandular fever/Found` | Found | Worldwide; common in teenagers. |
| `DISEASE/Glandular fever/Prevent` | Prevent | No vaccine. |
| `DISEASE/Glandular fever/Treat` | Treat | Rest. Avoid contact sport while the spleen is swollen. |
| `DISEASE/Glandular fever/Fact` | Card fact | Hides inside your own B-cells; risks spleen rupture. |
| `DISEASE/Glandular fever/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Spleen, Liver. |

### Cytomegalovirus

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Cytomegalovirus/Discovered` | Discovered | Isolated 1956. |
| `DISEASE/Cytomegalovirus/Causes` | Causes | Harmless in healthy people. It just hides for life. Dangerous to babies and the immunosuppressed. |
| `DISEASE/Cytomegalovirus/Found` | Found | Most adults worldwide carry it. |
| `DISEASE/Cytomegalovirus/Prevent` | Prevent | Hygiene; no vaccine yet. |
| `DISEASE/Cytomegalovirus/Treat` | Treat | Antivirals only when it reactivates. |
| `DISEASE/Cytomegalovirus/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Liver, Lungs. |

### Tuberculosis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Tuberculosis/Discovered` | Discovered | Bacterium found by Robert Koch, 1882. |
| `DISEASE/Tuberculosis/Causes` | Causes | Cough for two weeks or more, fever, weight loss, night sweats. Can lie dormant for YEARS. |
| `DISEASE/Tuberculosis/Found` | Found | Worldwide. India carries the largest burden of any country. |
| `DISEASE/Tuberculosis/Prevent` | Prevent | BCG vaccine; treating active cases; ventilation. |
| `DISEASE/Tuberculosis/Treat` | Treat | 6+ months of combination antibiotics. Not finishing the course breeds resistance. |
| `DISEASE/Tuberculosis/Fact` | Card fact | Can lie dormant in the lungs for years. |
| `DISEASE/Tuberculosis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Lungs. |

### Whooping cough

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Whooping cough/Discovered` | Discovered | Bordetella pertussis, identified 1906. |
| `DISEASE/Whooping cough/Causes` | Causes | Violent coughing fits with a 'whoop'; deadly in babies. |
| `DISEASE/Whooping cough/Found` | Found | Worldwide; returns where vaccination falls. |
| `DISEASE/Whooping cough/Prevent` | Prevent | DPT vaccine. |
| `DISEASE/Whooping cough/Treat` | Treat | Antibiotics, given early. |
| `DISEASE/Whooping cough/Fact` | Card fact | Violent coughing fits; DPT vaccine prevents it. |
| `DISEASE/Whooping cough/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Lungs. |

### Meningitis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Meningitis/Discovered` | Discovered | Meningococcus identified 1887. |
| `DISEASE/Meningitis/Causes` | Causes | Infects the lining of the brain. Can kill a healthy person within HOURS. |
| `DISEASE/Meningitis/Found` | Found | Worldwide; the African 'meningitis belt' worst. |
| `DISEASE/Meningitis/Prevent` | Prevent | Meningococcal vaccine. |
| `DISEASE/Meningitis/Treat` | Treat | Emergency antibiotics. Every hour counts. |
| `DISEASE/Meningitis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Brain. |

### Pneumonia

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Pneumonia/Discovered` | Discovered | Streptococcus pneumoniae, identified 1881. |
| `DISEASE/Pneumonia/Causes` | Causes | Fills the lungs with fluid. The single biggest infectious killer of children worldwide. |
| `DISEASE/Pneumonia/Found` | Found | Everywhere. |
| `DISEASE/Pneumonia/Prevent` | Prevent | Pneumococcal vaccine; flu vaccine; clean cooking fuel. |
| `DISEASE/Pneumonia/Treat` | Treat | Antibiotics and oxygen. |
| `DISEASE/Pneumonia/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Lungs. |

### Strep throat

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Strep throat/Discovered` | Discovered | Group A Streptococcus. |
| `DISEASE/Strep throat/Causes` | Causes | Sore throat. But if ignored, the antibodies you make against it can attack YOUR OWN HEART VALVES (rheumatic fever). |
| `DISEASE/Strep throat/Found` | Found | Worldwide; rheumatic heart disease is a major problem in India. |
| `DISEASE/Strep throat/Prevent` | Prevent | Treat sore throats properly. |
| `DISEASE/Strep throat/Treat` | Treat | Antibiotics. Which are given mainly to prevent the heart damage. |
| `DISEASE/Strep throat/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Heart, Kidneys. |

### Leprosy

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Leprosy/Discovered` | Discovered | Bacterium found by Gerhard Hansen, 1873. The first bacterium ever linked to human disease. |
| `DISEASE/Leprosy/Causes` | Causes | Attacks the nerves. Numbness means injuries go unnoticed, and THAT causes the deformity. Not the germ eating the flesh, as people wrongly believe. |
| `DISEASE/Leprosy/Found` | Found | India records a large share of the world's new cases. |
| `DISEASE/Leprosy/Prevent` | Prevent | IT IS NOT SPREAD BY TOUCH. It spreads by droplets, after months of close contact, and about 95% of people are naturally immune to it. It enters through the NOSE, which is why it is in the Nose lane and not the Contact lane. The belief that a handshake spreads leprosy is a myth that exiled people to colonies for centuries. |
| `DISEASE/Leprosy/Treat` | Treat | Completely curable with multi-drug therapy. Free worldwide since 1995. |
| `DISEASE/Leprosy/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Brain. |

### Legionnaires' disease

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Legionnaires' disease/Discovered` | Discovered | Named after a 1976 outbreak at an American Legion convention. |
| `DISEASE/Legionnaires' disease/Causes` | Causes | Severe pneumonia from bacteria in air-conditioning and water systems. |
| `DISEASE/Legionnaires' disease/Found` | Found | Worldwide, in buildings with poorly maintained water systems. |
| `DISEASE/Legionnaires' disease/Prevent` | Prevent | Maintain cooling towers and water tanks. |
| `DISEASE/Legionnaires' disease/Treat` | Treat | Antibiotics. |
| `DISEASE/Legionnaires' disease/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Lungs. |

### Diphtheria

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Diphtheria/Discovered` | Discovered | Antitoxin by von Behring, 1890. Winning the FIRST Nobel Prize in Medicine. |
| `DISEASE/Diphtheria/Causes` | Causes | A grey membrane covers the throat. Left alone, the bacteria release a TOXIN that attacks the heart. |
| `DISEASE/Diphtheria/Found` | Found | Worldwide where vaccination lapses; outbreaks still occur in India. |
| `DISEASE/Diphtheria/Prevent` | Prevent | DPT vaccine. |
| `DISEASE/Diphtheria/Treat` | Treat | Coat and engulf the bacteria early. Once the toxin is out, only ANTITOXIN stops it. |
| `DISEASE/Diphtheria/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Lungs. |

### Mucormycosis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Mucormycosis/Discovered` | Discovered | 'Black fungus'. Surged across India in 2021 among COVID patients. |
| `DISEASE/Mucormycosis/Causes` | Causes | Invades nose and sinuses, then the eye and BRAIN. Often fatal. |
| `DISEASE/Mucormycosis/Found` | Found | Worldwide, but it strikes the immunocompromised. Diabetics, steroid patients. |
| `DISEASE/Mucormycosis/Prevent` | Prevent | Control diabetes; use steroids carefully. |
| `DISEASE/Mucormycosis/Treat` | Treat | Antifungals and surgery. A pure OPPORTUNIST. It only wins when your defences are already down. |
| `DISEASE/Mucormycosis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Brain, Lungs. |

### Aspergillosis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Aspergillosis/Discovered` | Discovered | Aspergillus mould, described 1729. |
| `DISEASE/Aspergillosis/Causes` | Causes | A mould you breathe in daily. Harmless, unless your defences are weak. |
| `DISEASE/Aspergillosis/Found` | Found | Everywhere: soil, dust, damp buildings. |
| `DISEASE/Aspergillosis/Prevent` | Prevent | Avoid dust if immunocompromised. |
| `DISEASE/Aspergillosis/Treat` | Treat | Antifungals. Neutrophils are the key defence. Which is why neutropenia invites it in. |
| `DISEASE/Aspergillosis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Lungs. |

### Cryptococcus

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Cryptococcus/Discovered` | Discovered | Described 1894; a leading killer in AIDS. |
| `DISEASE/Cryptococcus/Causes` | Causes | Fungal meningitis. It invades the BRAIN. |
| `DISEASE/Cryptococcus/Found` | Found | Worldwide, in soil and pigeon droppings. |
| `DISEASE/Cryptococcus/Prevent` | Prevent | Hard to avoid; the real defence is a working immune system. |
| `DISEASE/Cryptococcus/Treat` | Treat | Antifungals. Mostly attacks people with HIV. |
| `DISEASE/Cryptococcus/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Brain. |

### Pneumocystis pneumonia

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Pneumocystis pneumonia/Discovered` | Discovered | Recognised in the 1980s as the disease that revealed AIDS. |
| `DISEASE/Pneumocystis pneumonia/Causes` | Causes | A fungus that only causes pneumonia when helper T-cells are destroyed. |
| `DISEASE/Pneumocystis pneumonia/Found` | Found | Worldwide, in the severely immunosuppressed. |
| `DISEASE/Pneumocystis pneumonia/Prevent` | Prevent | Preventive antibiotics for at-risk patients. |
| `DISEASE/Pneumocystis pneumonia/Treat` | Treat | Antibiotics/antifungals. It is a signpost of a collapsed immune system. |
| `DISEASE/Pneumocystis pneumonia/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Lungs. |

### Dengue

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Dengue/Discovered` | Discovered | Four different serotypes. This matters enormously. |
| `DISEASE/Dengue/Causes` | Causes | High fever, severe joint pain, crashing platelets (marrow). |
| `DISEASE/Dengue/Found` | Found | Tropics; a major monsoon disease across India. |
| `DISEASE/Dengue/Prevent` | Prevent | Aedes mosquito control. It bites in DAYTIME. Remove standing water. |
| `DISEASE/Dengue/Treat` | Treat | No cure; fluids. Never give aspirin. A SECOND dengue infection can be far worse (ADE). |
| `DISEASE/Dengue/Fact` | Card fact | Crashes the marrow's platelet supply. |
| `DISEASE/Dengue/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Liver, Bone Marrow. |

### Chikungunya

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Chikungunya/Discovered` | Discovered | First described in Tanzania, 1952. The name means 'to become contorted'. |
| `DISEASE/Chikungunya/Causes` | Causes | Fever and severe joint pain that can last months. |
| `DISEASE/Chikungunya/Found` | Found | Africa, Asia, the Americas; common in India. |
| `DISEASE/Chikungunya/Prevent` | Prevent | Aedes mosquito control. |
| `DISEASE/Chikungunya/Treat` | Treat | No antiviral; pain relief. |
| `DISEASE/Chikungunya/Fact` | Card fact | Mosquito virus; joint pain, sometimes myocarditis. |
| `DISEASE/Chikungunya/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Liver, Heart. |

### Japanese encephalitis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Japanese encephalitis/Discovered` | Discovered | Virus isolated in Japan, 1935. |
| `DISEASE/Japanese encephalitis/Causes` | Causes | Brain inflammation; often leaves permanent damage. |
| `DISEASE/Japanese encephalitis/Found` | Found | Rural Asia including India; pigs and birds are the reservoir. |
| `DISEASE/Japanese encephalitis/Prevent` | Prevent | JE vaccine; mosquito control. |
| `DISEASE/Japanese encephalitis/Treat` | Treat | No cure. Supportive care only. |
| `DISEASE/Japanese encephalitis/Fact` | Card fact | Mosquito-borne brain infection; vaccine-preventable. |
| `DISEASE/Japanese encephalitis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Brain. |

### Yellow fever

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Yellow fever/Discovered` | Discovered | Shown to be mosquito-borne by Walter Reed, 1900. |
| `DISEASE/Yellow fever/Causes` | Causes | Fever, liver failure and jaundice (the 'yellow'), bleeding. |
| `DISEASE/Yellow fever/Found` | Found | Africa and South America. |
| `DISEASE/Yellow fever/Prevent` | Prevent | One highly effective, lifelong vaccine. |
| `DISEASE/Yellow fever/Treat` | Treat | Supportive care. |
| `DISEASE/Yellow fever/Fact` | Card fact | Attacks the liver. Hence the jaundice. |
| `DISEASE/Yellow fever/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Liver, Kidneys. |

### Zika

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Zika/Discovered` | Discovered | Identified 1947; caused a global emergency in 2015-16. |
| `DISEASE/Zika/Causes` | Causes | Mild in adults. But causes severe brain defects in unborn babies. |
| `DISEASE/Zika/Found` | Found | Tropics. |
| `DISEASE/Zika/Prevent` | Prevent | Mosquito control; protect pregnancies. |
| `DISEASE/Zika/Treat` | Treat | No specific treatment. |
| `DISEASE/Zika/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Brain. |

### West Nile fever

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/West Nile fever/Discovered` | Discovered | Isolated in Uganda, 1937. |
| `DISEASE/West Nile fever/Causes` | Causes | Usually mild; occasionally causes brain inflammation. |
| `DISEASE/West Nile fever/Found` | Found | Africa, Europe, Americas, Asia. |
| `DISEASE/West Nile fever/Prevent` | Prevent | Mosquito control. |
| `DISEASE/West Nile fever/Treat` | Treat | Supportive care. |
| `DISEASE/West Nile fever/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Brain. |

### Rabies

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Rabies/Discovered` | Discovered | Vaccine by Louis Pasteur, 1885. |
| `DISEASE/Rabies/Causes` | Causes | Creeps up your NERVES to the brain, where antibodies cannot follow. Almost 100% fatal once symptoms begin. |
| `DISEASE/Rabies/Found` | Found | Worldwide; dogs are the main source in India. |
| `DISEASE/Rabies/Prevent` | Prevent | Vaccinate dogs. Wash any bite or scratch with soap and running water for 15 minutes, then see a doctor at once. |
| `DISEASE/Rabies/Treat` | Treat | The doctor decides by the kind of exposure. A lick on unbroken skin needs no vaccine. A graze that does not bleed needs the vaccine. A bite or scratch that bleeds needs the vaccine and immunoglobulin. It works only BEFORE symptoms start. |
| `DISEASE/Rabies/Fact` | Card fact | Creeps inside nerves where antibodies can't follow. |
| `DISEASE/Rabies/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Brain. |

### HIV

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/HIV/Discovered` | Discovered | Identified 1983 by Montagnier and Barré-Sinoussi (Nobel Prize). |
| `DISEASE/HIV/Causes` | Causes | It destroys HELPER T-CELLS. The commanders of your immune system. Without them, ordinary germs become lethal. |
| `DISEASE/HIV/Found` | Found | Worldwide; ~39 million people live with HIV. Spread by unprotected sex, shared needles, and infected blood. |
| `DISEASE/HIV/Prevent` | Prevent | Condoms; never share needles; screened blood; PrEP medication. It is NOT spread by mosquitoes, sharing food, or touching. A myth worth killing. |
| `DISEASE/HIV/Treat` | Treat | Antiretroviral therapy: not a cure, but people now live full lives, and treatment makes them unable to pass it on. Attacking the immune system itself is why HIV is so dangerous. |
| `DISEASE/HIV/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Bone Marrow, Spleen. |

### Hepatitis B

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Hepatitis B/Discovered` | Discovered | Discovered by Baruch Blumberg, 1965 (Nobel Prize). First anti-cancer vaccine. |
| `DISEASE/Hepatitis B/Causes` | Causes | Attacks the liver; can persist for life and cause liver cancer. |
| `DISEASE/Hepatitis B/Found` | Found | Worldwide; ~250 million chronic carriers. |
| `DISEASE/Hepatitis B/Prevent` | Prevent | Hepatitis B vaccine. Given at birth in India. |
| `DISEASE/Hepatitis B/Treat` | Treat | Antivirals control it; the vaccine prevents it. |
| `DISEASE/Hepatitis B/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Liver. |

### Hepatitis C

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Hepatitis C/Discovered` | Discovered | Identified 1989; Nobel Prize 2020. |
| `DISEASE/Hepatitis C/Causes` | Causes | Silently scars the liver for decades. Cirrhosis and cancer. |
| `DISEASE/Hepatitis C/Found` | Found | Worldwide. |
| `DISEASE/Hepatitis C/Prevent` | Prevent | No vaccine yet; screened blood and clean needles. |
| `DISEASE/Hepatitis C/Treat` | Treat | CURABLE since 2014 with direct-acting antivirals. One of medicine's great wins. |
| `DISEASE/Hepatitis C/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Liver. |

### Chagas disease

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Chagas disease/Discovered` | Discovered | Discovered by Carlos Chagas, 1909. He found the parasite, the vector and the disease. |
| `DISEASE/Chagas disease/Causes` | Causes | A parasite that HIDES INSIDE HEART MUSCLE for decades, then destroys it. |
| `DISEASE/Chagas disease/Found` | Found | Latin America. |
| `DISEASE/Chagas disease/Prevent` | Prevent | Control the 'kissing bug'; improve housing. |
| `DISEASE/Chagas disease/Treat` | Treat | Drugs work early; once the heart is damaged, it is irreversible. |
| `DISEASE/Chagas disease/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Heart. |

### Lyme disease

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Lyme disease/Discovered` | Discovered | Identified in Lyme, Connecticut, 1975. |
| `DISEASE/Lyme disease/Causes` | Causes | Bull's-eye rash; can attack the heart (Lyme carditis) and nerves. |
| `DISEASE/Lyme disease/Found` | Found | North America, Europe, parts of Asia. From tick bites. |
| `DISEASE/Lyme disease/Prevent` | Prevent | Cover skin in woods; remove ticks quickly. |
| `DISEASE/Lyme disease/Treat` | Treat | Antibiotics. Very effective if caught early. |
| `DISEASE/Lyme disease/Fact` | Card fact | Tick bite; can cause Lyme carditis in the heart. |
| `DISEASE/Lyme disease/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Brain, Heart. |

### Plague

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Plague/Discovered` | Discovered | Yersinia pestis. The Black Death killed a third of Europe (1347-51). |
| `DISEASE/Plague/Causes` | Causes | Swollen lymph nodes ('buboes'); the lung form spreads person to person and kills fast. |
| `DISEASE/Plague/Found` | Found | Rare now; pockets in Africa, Asia, the Americas. |
| `DISEASE/Plague/Prevent` | Prevent | Rodent and flea control. |
| `DISEASE/Plague/Treat` | Treat | Curable with prompt antibiotics. |
| `DISEASE/Plague/Fact` | Card fact | Flea bites. The historical Black Death. |
| `DISEASE/Plague/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Lungs, Spleen. |

### Scrub typhus

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Scrub typhus/Discovered` | Discovered | Recognised in Asia; a major cause of fever in India. |
| `DISEASE/Scrub typhus/Causes` | Causes | Fever with a black scab at the mite bite; can cause pneumonia and brain inflammation. |
| `DISEASE/Scrub typhus/Found` | Found | The 'tsutsugamushi triangle'. Including India. |
| `DISEASE/Scrub typhus/Prevent` | Prevent | Avoid mite-infested scrub; protective clothing. |
| `DISEASE/Scrub typhus/Treat` | Treat | Doxycycline. Cheap and highly effective. |
| `DISEASE/Scrub typhus/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Lungs, Brain. |

### Malaria

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Malaria/Discovered` | Discovered | Ronald Ross proved mosquitoes carry it. In Secunderabad, INDIA, 1897. Nobel Prize. |
| `DISEASE/Malaria/Causes` | Causes | Bite → LIVER (hides inside liver cells) → bursts into blood → fever cycles, anaemia, cerebral malaria. |
| `DISEASE/Malaria/Found` | Found | Tropics; still a major disease in India. |
| `DISEASE/Malaria/Prevent` | Prevent | Nets, repellents, draining standing water. |
| `DISEASE/Malaria/Treat` | Treat | Antimalarials. P. vivax needs a SECOND drug to clear the liver. Or it relapses months later. |
| `DISEASE/Malaria/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Liver. |

### Malaria (blood)

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Malaria (blood)/Discovered` | Discovered | The blood stage. Merozoites bursting out of the liver. |
| `DISEASE/Malaria (blood)/Causes` | Causes | Invades red blood cells; causes the classic fever cycles. |
| `DISEASE/Malaria (blood)/Found` | Found | Tropics. |
| `DISEASE/Malaria (blood)/Prevent` | Prevent | Mosquito control. |
| `DISEASE/Malaria (blood)/Treat` | Treat | NOW antibodies and phagocytes can reach it. This is the stage you can actually fight. |
| `DISEASE/Malaria (blood)/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Spleen, Brain. |

### Kala-azar

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Kala-azar/Discovered` | Discovered | Visceral leishmaniasis. Sir Upendranath Brahmachari developed the first cure. In India, 1920. |
| `DISEASE/Kala-azar/Causes` | Causes | HIDES INSIDE YOUR MACROPHAGES. It turns your own defender cell into its home. Destroys the spleen; fatal untreated. |
| `DISEASE/Kala-azar/Found` | Found | Bihar, India, has historically carried a large share of the world's cases. |
| `DISEASE/Kala-azar/Prevent` | Prevent | Sandfly control; indoor spraying. |
| `DISEASE/Kala-azar/Treat` | Treat | Liposomal amphotericin B. India has driven cases down dramatically. |
| `DISEASE/Kala-azar/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Spleen, Bone Marrow. |

### Sleeping sickness

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Sleeping sickness/Discovered` | Discovered | African trypanosomiasis; the parasite was found in 1901. |
| `DISEASE/Sleeping sickness/Causes` | Causes | ANTIGENIC VARIATION. It keeps changing its coat, so your antibodies never quite fit. Eventually invades the brain. |
| `DISEASE/Sleeping sickness/Found` | Found | Sub-Saharan Africa; spread by the tsetse fly. |
| `DISEASE/Sleeping sickness/Prevent` | Prevent | Vector control. |
| `DISEASE/Sleeping sickness/Treat` | Treat | Drugs exist, and cases have collapsed. Its trick. Changing disguise. Is why a vaccine is so hard. |
| `DISEASE/Sleeping sickness/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Brain. |

### Filariasis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Filariasis/Discovered` | Discovered | Elephantiasis; the worm was found by Patrick Manson, 1877. |
| `DISEASE/Filariasis/Causes` | Causes | Adult worms BLOCK YOUR LYMPHATIC VESSELS. Fluid cannot drain, and limbs swell enormously. |
| `DISEASE/Filariasis/Found` | Found | Tropics; India has run one of the world's largest elimination programmes. |
| `DISEASE/Filariasis/Prevent` | Prevent | Mass drug administration; mosquito control. |
| `DISEASE/Filariasis/Treat` | Treat | Antiparasitic drugs kill the worms; the swelling is often permanent. |
| `DISEASE/Filariasis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Bone Marrow, Spleen. |

### Snake venom

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Snake venom/Discovered` | Discovered | Antivenom invented by Albert Calmette, 1895. Using antibodies from horses. |
| `DISEASE/Snake venom/Causes` | Causes | Not alive, not a germ. A mix of toxic proteins. Attacks heart, kidneys and nerves. |
| `DISEASE/Snake venom/Found` | Found | India has the world's highest snakebite death toll. Roughly 58,000 a year. |
| `DISEASE/Snake venom/Prevent` | Prevent | Boots and a torch after dark; never reach blindly into grass. |
| `DISEASE/Snake venom/Treat` | Treat | A snakebite needs a hospital straight away. Keep the person still. ANTIVENOM. Borrowed antibodies. PASSIVE immunity: instant, but temporary. |
| `DISEASE/Snake venom/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Heart, Kidneys. |

### Russell's viper venom

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Russell's viper venom/Discovered` | Discovered | One of India's 'Big Four' snakes. |
| `DISEASE/Russell's viper venom/Causes` | Causes | Destroys blood clotting and shreds the KIDNEYS. A leading cause of snakebite death in India. |
| `DISEASE/Russell's viper venom/Found` | Found | Across the Indian subcontinent. |
| `DISEASE/Russell's viper venom/Prevent` | Prevent | Boots; clear rubble near homes; torch at night. |
| `DISEASE/Russell's viper venom/Treat` | Treat | Antivenom, urgently. Dialysis may be needed for the kidneys. |
| `DISEASE/Russell's viper venom/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Kidneys. |

### Red scorpion sting

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Red scorpion sting/Discovered` | Discovered | Indian red scorpion. Among the most lethal scorpions in the world. |
| `DISEASE/Red scorpion sting/Causes` | Causes | Venom floods the body with adrenaline; the HEART and LUNGS fail. |
| `DISEASE/Red scorpion sting/Found` | Found | Western and southern India; a major cause of child deaths in some districts. |
| `DISEASE/Red scorpion sting/Prevent` | Prevent | Shake out shoes; seal home floors. |
| `DISEASE/Red scorpion sting/Treat` | Treat | The drug prazosin transformed survival. An Indian medical breakthrough. |
| `DISEASE/Red scorpion sting/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Heart, Lungs. |

### Tetanus

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Tetanus/Discovered` | Discovered | Toxin isolated 1890 by Kitasato and von Behring. |
| `DISEASE/Tetanus/Causes` | Causes | Its TOXIN locks the muscles rigid. 'lockjaw'. Not contagious at all. |
| `DISEASE/Tetanus/Found` | Found | Soil and rusty metal, worldwide. |
| `DISEASE/Tetanus/Prevent` | Prevent | Tetanus vaccine and boosters; clean wounds. |
| `DISEASE/Tetanus/Treat` | Treat | Antitoxin and intensive care. Only antibodies can neutralise a toxin. |
| `DISEASE/Tetanus/Fact` | Card fact | A toxin that locks muscles ('lockjaw'). |
| `DISEASE/Tetanus/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Brain. |

### MRSA

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/MRSA/Discovered` | Discovered | Methicillin-resistant Staph aureus, first seen 1961. |
| `DISEASE/MRSA/Causes` | Causes | Skin abscesses. And in the blood it can seed ANY organ, including heart valves. |
| `DISEASE/MRSA/Found` | Found | Worldwide, especially hospitals. |
| `DISEASE/MRSA/Prevent` | Prevent | Hand hygiene; careful antibiotic use. |
| `DISEASE/MRSA/Treat` | Treat | Only a few antibiotics still work. The classic superbug. |
| `DISEASE/MRSA/Fact` | Card fact | A superbug. In the blood it can seed ANY organ, including heart valves. |
| `DISEASE/MRSA/CanInfect` | Can infect (game simplification) | In the game, this disease can damage any organ. |

### Cellulitis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Cellulitis/Discovered` | Discovered | Caused by Streptococcus or Staphylococcus. |
| `DISEASE/Cellulitis/Causes` | Causes | Hot, red, spreading skin infection; can reach blood, bone and heart valves. |
| `DISEASE/Cellulitis/Found` | Found | Worldwide. |
| `DISEASE/Cellulitis/Prevent` | Prevent | Clean and cover cuts. |
| `DISEASE/Cellulitis/Treat` | Treat | Antibiotics. |
| `DISEASE/Cellulitis/Fact` | Card fact | Staph/Strep skin infection; can settle on heart valves. |
| `DISEASE/Cellulitis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Bone Marrow, Heart. |

### Leptospirosis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Leptospirosis/Discovered` | Discovered | Bacterium identified 1907. |
| `DISEASE/Leptospirosis/Causes` | Causes | Fever, then kidney and liver failure (Weil's disease). |
| `DISEASE/Leptospirosis/Found` | Found | Tropics; a monsoon and flood disease in India. |
| `DISEASE/Leptospirosis/Prevent` | Prevent | Avoid wading in floodwater with open cuts; rodent control. |
| `DISEASE/Leptospirosis/Treat` | Treat | Antibiotics, early. |
| `DISEASE/Leptospirosis/Fact` | Card fact | Enters through cuts in floodwater. A monsoon risk. |
| `DISEASE/Leptospirosis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Kidneys, Liver. |

### Gas gangrene

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Gas gangrene/Discovered` | Discovered | Clostridium perfringens. Notorious in the trenches of WWI. |
| `DISEASE/Gas gangrene/Causes` | Causes | Destroys tissue fast, producing gas; its toxins poison the kidneys. |
| `DISEASE/Gas gangrene/Found` | Found | Worldwide, in deep dirty wounds. |
| `DISEASE/Gas gangrene/Prevent` | Prevent | Clean deep wounds promptly. |
| `DISEASE/Gas gangrene/Treat` | Treat | Surgery plus antibiotics. A true emergency. |
| `DISEASE/Gas gangrene/Fact` | Card fact | Destroys deep tissue fast; a surgical emergency. |
| `DISEASE/Gas gangrene/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Kidneys, Liver. |

### Syphilis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Syphilis/Discovered` | Discovered | Bacterium found 1905; the first 'magic bullet' drug (Salvarsan) targeted it. |
| `DISEASE/Syphilis/Causes` | Causes | Progresses over years to attack the brain and heart. Can pass to an unborn baby. |
| `DISEASE/Syphilis/Found` | Found | Worldwide; rising again. |
| `DISEASE/Syphilis/Prevent` | Prevent | Safe practices; screening in pregnancy. |
| `DISEASE/Syphilis/Treat` | Treat | Penicillin. Still completely effective after 80 years. |
| `DISEASE/Syphilis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Brain, Heart. |

### Brucellosis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Brucellosis/Discovered` | Discovered | Found by David Bruce in 1887, in soldiers with Malta fever. Goat's milk was shown to be the source in 1905, by Themistocles Zammit. |
| `DISEASE/Brucellosis/Causes` | Causes | Undulating fever; settles in the spleen, liver and bones. |
| `DISEASE/Brucellosis/Found` | Found | Worldwide, from unpasteurised milk and infected livestock. |
| `DISEASE/Brucellosis/Prevent` | Prevent | Pasteurise milk; vaccinate animals. |
| `DISEASE/Brucellosis/Treat` | Treat | Long courses of antibiotics. |
| `DISEASE/Brucellosis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Spleen, Liver. |

### Cold sore

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Cold sore/Discovered` | Discovered | Herpes simplex virus; known since antiquity. |
| `DISEASE/Cold sore/Causes` | Causes | Blisters on the lip. Then retreats into your NERVES to hide from antibodies. |
| `DISEASE/Cold sore/Found` | Found | Worldwide; most adults carry it. |
| `DISEASE/Cold sore/Prevent` | Prevent | Avoid contact during an outbreak. |
| `DISEASE/Cold sore/Treat` | Treat | Antivirals shorten attacks. It is never fully cleared. |
| `DISEASE/Cold sore/Fact` | Card fact | Retreats into nerves to hide from antibodies. |
| `DISEASE/Cold sore/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Brain. |

### Human papillomavirus

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Human papillomavirus/Discovered` | Discovered | Link to cervical cancer proven by Harald zur Hausen (Nobel Prize, 2008). |
| `DISEASE/Human papillomavirus/Causes` | Causes | Hides inside cells for years and can turn them cancerous. It causes almost ALL cervical cancer. |
| `DISEASE/Human papillomavirus/Found` | Found | Worldwide; most adults meet it at some point. |
| `DISEASE/Human papillomavirus/Prevent` | Prevent | The HPV VACCINE protects against the types that cause most cervical cancer. India began rolling it out nationally; it works best given before exposure. |
| `DISEASE/Human papillomavirus/Treat` | Treat | No antiviral. Screening catches early changes. Like the Hepatitis B vaccine before it, this vaccine stops a cancer before it starts. |
| `DISEASE/Human papillomavirus/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Liver. |

### Ebola

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Ebola/Discovered` | Discovered | First outbreak near the Ebola River, 1976. |
| `DISEASE/Ebola/Causes` | Causes | Massive internal bleeding; liver and spleen collapse. Kills up to 90%. |
| `DISEASE/Ebola/Found` | Found | Central and West Africa. |
| `DISEASE/Ebola/Prevent` | Prevent | Isolation, protective equipment. And now a working vaccine. |
| `DISEASE/Ebola/Treat` | Treat | Antibody treatments and supportive care; survival has improved greatly. |
| `DISEASE/Ebola/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Liver, Spleen. |

### Anthrax

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Anthrax/Discovered` | Discovered | Robert Koch used it in 1876 to PROVE germs cause disease. Pasteur vaccinated sheep in 1881. |
| `DISEASE/Anthrax/Causes` | Causes | Its TOXIN kills cells directly; the inhaled form is nearly always fatal. |
| `DISEASE/Anthrax/Found` | Found | Soil worldwide; affects livestock handlers. |
| `DISEASE/Anthrax/Prevent` | Prevent | Vaccinate livestock; handle hides carefully. |
| `DISEASE/Anthrax/Treat` | Treat | Antibiotics plus ANTITOXIN. The toxin must be neutralised separately. |
| `DISEASE/Anthrax/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Lungs. |

### Hookworm

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Hookworm/Discovered` | Discovered | Linked to anaemia by Arthur Looss, 1898. He infected himself by accident. |
| `DISEASE/Hookworm/Causes` | Causes | Burrows in through BARE SKIN, travels to the gut, and drinks your blood. Causing anaemia. |
| `DISEASE/Hookworm/Found` | Found | Warm damp soil where people walk barefoot. |
| `DISEASE/Hookworm/Prevent` | Prevent | Wear shoes; sanitation. |
| `DISEASE/Hookworm/Treat` | Treat | Deworming tablets plus iron. |
| `DISEASE/Hookworm/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Bone Marrow. |

### Schistosomiasis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Schistosomiasis/Discovered` | Discovered | Worm found by Theodor Bilharz, 1851. |
| `DISEASE/Schistosomiasis/Causes` | Causes | Larvae penetrate skin in fresh water; adult worms scar the liver and bladder. |
| `DISEASE/Schistosomiasis/Found` | Found | Africa, Middle East, parts of Asia. |
| `DISEASE/Schistosomiasis/Prevent` | Prevent | Avoid infested fresh water; snail control. |
| `DISEASE/Schistosomiasis/Treat` | Treat | Praziquantel. A single effective drug. |
| `DISEASE/Schistosomiasis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Liver, Spleen. |

### Guinea worm

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Guinea worm/Discovered` | Discovered | Ancient. Possibly the 'fiery serpent' of the Bible. |
| `DISEASE/Guinea worm/Causes` | Causes | A metre-long worm slowly emerges through the skin. |
| `DISEASE/Guinea worm/Found` | Found | ALMOST ERADICATED. From 3.5 million cases in 1986 to a handful today. |
| `DISEASE/Guinea worm/Prevent` | Prevent | Filter drinking water. No drug, no vaccine. Just clean water. |
| `DISEASE/Guinea worm/Treat` | Treat | Wind the worm out slowly. Proof that prevention alone can defeat a disease. |
| `DISEASE/Guinea worm/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Bone Marrow. |

### Histoplasmosis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Histoplasmosis/Discovered` | Discovered | Described 1906. |
| `DISEASE/Histoplasmosis/Causes` | Causes | A fungus from soil with bird or bat droppings; attacks the lungs and spleen. |
| `DISEASE/Histoplasmosis/Found` | Found | Worldwide, including river valleys of India. |
| `DISEASE/Histoplasmosis/Prevent` | Prevent | Avoid dusty caves and bird roosts. |
| `DISEASE/Histoplasmosis/Treat` | Treat | Antifungals; often self-limiting in healthy people. |
| `DISEASE/Histoplasmosis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Lungs, Spleen. |

### Typhoid

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Typhoid/Discovered` | Discovered | Salmonella Typhi; 'Typhoid Mary' spread it while healthy herself. |
| `DISEASE/Typhoid/Causes` | Causes | Prolonged high fever; infects the liver, spleen and gut. |
| `DISEASE/Typhoid/Found` | Found | Where sanitation is poor. Common in South Asia. |
| `DISEASE/Typhoid/Prevent` | Prevent | Clean water; typhoid conjugate vaccine. |
| `DISEASE/Typhoid/Treat` | Treat | Antibiotics. But drug-resistant typhoid is spreading in India and Pakistan. |
| `DISEASE/Typhoid/Fact` | Card fact | Unclean water; hits liver and spleen. |
| `DISEASE/Typhoid/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Liver, Spleen. |

### Cholera

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Cholera/Discovered` | Discovered | John Snow traced it to a London water pump in 1854. The birth of epidemiology. |
| `DISEASE/Cholera/Causes` | Causes | Its TOXIN forces the gut to pour out litres of water. Dehydration kills within hours. |
| `DISEASE/Cholera/Found` | Found | Outbreaks wherever water is contaminated. |
| `DISEASE/Cholera/Prevent` | Prevent | Clean water and sanitation; oral vaccine. |
| `DISEASE/Cholera/Treat` | Treat | Oral rehydration salts (ORS). Simple, cheap, and one of the great lifesavers. |
| `DISEASE/Cholera/Fact` | Card fact | Dehydration wrecks the kidneys. |
| `DISEASE/Cholera/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Kidneys. |

### Dysentery

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Dysentery/Discovered` | Discovered | Shigella, identified by Kiyoshi Shiga, 1897. |
| `DISEASE/Dysentery/Causes` | Causes | Bloody diarrhoea; can damage the kidneys. |
| `DISEASE/Dysentery/Found` | Found | Where hygiene is poor. |
| `DISEASE/Dysentery/Prevent` | Prevent | Handwashing, clean water. |
| `DISEASE/Dysentery/Treat` | Treat | Rehydration; antibiotics when severe. |
| `DISEASE/Dysentery/Fact` | Card fact | Bloody diarrhoea from dirty water. |
| `DISEASE/Dysentery/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Kidneys. |

### Food poisoning

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Food poisoning/Discovered` | Discovered | E. coli described by Theodor Escherich, 1885. |
| `DISEASE/Food poisoning/Causes` | Causes | Cramps and diarrhoea; some strains harm the kidneys. |
| `DISEASE/Food poisoning/Found` | Found | Worldwide. |
| `DISEASE/Food poisoning/Prevent` | Prevent | Cook food properly; wash hands. |
| `DISEASE/Food poisoning/Treat` | Treat | Usually self-limiting; rehydration. |
| `DISEASE/Food poisoning/Fact` | Card fact | Some E. coli damage the kidneys (HUS). |
| `DISEASE/Food poisoning/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Kidneys. |

### Listeria

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Listeria/Discovered` | Discovered | Named after Joseph Lister, 1940. |
| `DISEASE/Listeria/Causes` | Causes | Survives refrigeration; crosses into the BRAIN and the placenta. |
| `DISEASE/Listeria/Found` | Found | Soft cheeses, deli meats; worldwide. |
| `DISEASE/Listeria/Prevent` | Prevent | Avoid unpasteurised dairy in pregnancy. |
| `DISEASE/Listeria/Treat` | Treat | Antibiotics. |
| `DISEASE/Listeria/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Brain. |

### Stomach ulcer (H. pylori)

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Stomach ulcer (H. pylori)/Discovered` | Discovered | Barry Marshall DRANK the bacteria in 1984 to prove they cause ulcers. He won the Nobel Prize. |
| `DISEASE/Stomach ulcer (H. pylori)/Causes` | Causes | Burrows into the stomach lining; causes ulcers and stomach cancer. |
| `DISEASE/Stomach ulcer (H. pylori)/Found` | Found | Perhaps half the world carries it. |
| `DISEASE/Stomach ulcer (H. pylori)/Prevent` | Prevent | Hygiene and clean water. |
| `DISEASE/Stomach ulcer (H. pylori)/Treat` | Treat | Antibiotics CURE it. Ulcers were once thought to be caused by stress. |
| `DISEASE/Stomach ulcer (H. pylori)/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Liver. |

### Rotavirus

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Rotavirus/Discovered` | Discovered | Discovered 1973. |
| `DISEASE/Rotavirus/Causes` | Causes | Severe diarrhoea and dehydration in young children. |
| `DISEASE/Rotavirus/Found` | Found | Worldwide; a leading killer of children before vaccines. |
| `DISEASE/Rotavirus/Prevent` | Prevent | Rotavirus vaccine. Now in India's immunisation programme. |
| `DISEASE/Rotavirus/Treat` | Treat | Oral rehydration. |
| `DISEASE/Rotavirus/Fact` | Card fact | A top cause of child diarrhoea. Vaccine-preventable. |
| `DISEASE/Rotavirus/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Kidneys. |

### Hepatitis A

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Hepatitis A/Discovered` | Discovered | Virus identified 1973. |
| `DISEASE/Hepatitis A/Causes` | Causes | Liver inflammation and jaundice; no chronic form. |
| `DISEASE/Hepatitis A/Found` | Found | Where sanitation is poor. |
| `DISEASE/Hepatitis A/Prevent` | Prevent | Vaccine; clean food and water. |
| `DISEASE/Hepatitis A/Treat` | Treat | Rest; recovery is usually complete. |
| `DISEASE/Hepatitis A/Fact` | Card fact | A liver virus from contaminated food or water. |
| `DISEASE/Hepatitis A/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Liver. |

### Hepatitis E

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Hepatitis E/Discovered` | Discovered | Recognised after outbreaks in INDIA in the 1970s-80s. |
| `DISEASE/Hepatitis E/Causes` | Causes | Liver inflammation; especially dangerous in pregnancy. |
| `DISEASE/Hepatitis E/Found` | Found | Waterborne; common in South Asia. |
| `DISEASE/Hepatitis E/Prevent` | Prevent | Clean water. |
| `DISEASE/Hepatitis E/Treat` | Treat | Supportive care. |
| `DISEASE/Hepatitis E/Fact` | Card fact | Waterborne liver virus. |
| `DISEASE/Hepatitis E/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Liver. |

### Norovirus

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Norovirus/Discovered` | Discovered | Traced to an outbreak in Norwalk, Ohio, 1968. |
| `DISEASE/Norovirus/Causes` | Causes | Sudden violent vomiting and diarrhoea; astonishingly contagious. |
| `DISEASE/Norovirus/Found` | Found | Worldwide. Famous on cruise ships and in schools. |
| `DISEASE/Norovirus/Prevent` | Prevent | Handwashing (alcohol gel works poorly here). |
| `DISEASE/Norovirus/Treat` | Treat | Rehydration; passes in a couple of days. |
| `DISEASE/Norovirus/Fact` | Card fact | The 'winter vomiting' bug. |
| `DISEASE/Norovirus/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Kidneys. |

### Polio

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Polio/Discovered` | Discovered | Vaccines by Salk (1955) and Sabin (oral, 1961). |
| `DISEASE/Polio/Causes` | Causes | Enters through the gut; destroys nerve cells and paralyses. |
| `DISEASE/Polio/Found` | Found | Nearly eradicated. INDIA was declared polio-free in 2014. |
| `DISEASE/Polio/Prevent` | Prevent | Oral polio vaccine. One of the great public-health triumphs. |
| `DISEASE/Polio/Treat` | Treat | No cure for the paralysis. Prevention is everything. |
| `DISEASE/Polio/Fact` | Card fact | Enters via the gut, attacks nerves. |
| `DISEASE/Polio/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Brain. |

### Botulism

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Botulism/Discovered` | Discovered | Toxin identified 1895. The most poisonous substance known to science. |
| `DISEASE/Botulism/Causes` | Causes | Not alive. Paralyses every muscle, including breathing. A few nanograms can kill. |
| `DISEASE/Botulism/Found` | Found | Improperly canned or preserved food. |
| `DISEASE/Botulism/Prevent` | Prevent | Proper canning; never feed honey to infants. |
| `DISEASE/Botulism/Treat` | Treat | ANTITOXIN. (In tiny doses this same toxin is Botox.) |
| `DISEASE/Botulism/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Brain. |

### Shiga toxin (E. coli O157)

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Shiga toxin (E. coli O157)/Discovered` | Discovered | Named after Kiyoshi Shiga. |
| `DISEASE/Shiga toxin (E. coli O157)/Causes` | Causes | Not alive. Destroys the KIDNEYS (haemolytic uraemic syndrome), especially in children. |
| `DISEASE/Shiga toxin (E. coli O157)/Found` | Found | Undercooked beef, unpasteurised milk. |
| `DISEASE/Shiga toxin (E. coli O157)/Prevent` | Prevent | Cook meat thoroughly. |
| `DISEASE/Shiga toxin (E. coli O157)/Treat` | Treat | Supportive care and dialysis. Antibiotics can make it WORSE by releasing more toxin. |
| `DISEASE/Shiga toxin (E. coli O157)/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Kidneys. |

### Roundworm

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Roundworm/Discovered` | Discovered | Ascaris lumbricoides. Grows up to 35 cm long. |
| `DISEASE/Roundworm/Causes` | Causes | Larvae migrate THROUGH THE LUNGS, then return to the gut. Can block the intestines. |
| `DISEASE/Roundworm/Found` | Found | Where sanitation is poor. One of the commonest infections on Earth. |
| `DISEASE/Roundworm/Prevent` | Prevent | Sanitation; deworming programmes. |
| `DISEASE/Roundworm/Treat` | Treat | Deworming tablets. Too big for any cell to swallow. |
| `DISEASE/Roundworm/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Lungs, Liver. |

### Tapeworm

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Tapeworm/Discovered` | Discovered | Neurocysticercosis recognised as a major cause of epilepsy. |
| `DISEASE/Tapeworm/Causes` | Causes | Larvae form cysts IN THE BRAIN. A leading cause of adult-onset epilepsy in India. |
| `DISEASE/Tapeworm/Found` | Found | Where pigs are raised with poor sanitation. |
| `DISEASE/Tapeworm/Prevent` | Prevent | Cook pork thoroughly; sanitation; handwashing. |
| `DISEASE/Tapeworm/Treat` | Treat | Antiparasitic drugs plus anti-seizure medicine. |
| `DISEASE/Tapeworm/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Brain. |

### Whipworm

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Whipworm/Discovered` | Discovered | Trichuris trichiura. |
| `DISEASE/Whipworm/Causes` | Causes | Burrows into the gut wall; causes chronic blood loss and anaemia in children. |
| `DISEASE/Whipworm/Found` | Found | Warm, humid regions worldwide. |
| `DISEASE/Whipworm/Prevent` | Prevent | Sanitation; handwashing. |
| `DISEASE/Whipworm/Treat` | Treat | Deworming tablets. |
| `DISEASE/Whipworm/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Bone Marrow. |

### Amoebiasis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Amoebiasis/Discovered` | Discovered | Entamoeba histolytica. The species name means 'tissue-dissolving'. |
| `DISEASE/Amoebiasis/Causes` | Causes | Eats through the gut wall and forms a LIVER ABSCESS. |
| `DISEASE/Amoebiasis/Found` | Found | Common in India and other tropical regions. |
| `DISEASE/Amoebiasis/Prevent` | Prevent | Clean water; wash vegetables. |
| `DISEASE/Amoebiasis/Treat` | Treat | Metronidazole; the abscess may need draining. |
| `DISEASE/Amoebiasis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Liver. |

### Giardia

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Giardia/Discovered` | Discovered | Seen by Antonie van Leeuwenhoek in 1681. In his own stool. |
| `DISEASE/Giardia/Causes` | Causes | Coats the gut and blocks absorption. You eat, but you starve. Draining your energy. |
| `DISEASE/Giardia/Found` | Found | Worldwide; 'beaver fever' from streams and unclean water. |
| `DISEASE/Giardia/Prevent` | Prevent | Filter or boil water. |
| `DISEASE/Giardia/Treat` | Treat | Antiparasitic drugs. |
| `DISEASE/Giardia/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Liver. |

### Toxoplasmosis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Toxoplasmosis/Discovered` | Discovered | Identified 1908. |
| `DISEASE/Toxoplasmosis/Causes` | Causes | Forms silent CYSTS IN THE BRAIN and hides there for life. Dangerous to unborn babies and to people with AIDS. |
| `DISEASE/Toxoplasmosis/Found` | Found | Worldwide. From undercooked meat and cat faeces. |
| `DISEASE/Toxoplasmosis/Prevent` | Prevent | Cook meat; pregnant women should avoid cat litter. |
| `DISEASE/Toxoplasmosis/Treat` | Treat | Drugs only when it reactivates. |
| `DISEASE/Toxoplasmosis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Brain. |

### Candida

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Candida/Discovered` | Discovered | A yeast that lives on almost everyone, harmlessly. |
| `DISEASE/Candida/Causes` | Causes | Normally kept in check by your immune system and your other microbes. But if either falls, it invades ANY organ. |
| `DISEASE/Candida/Found` | Found | Everywhere. It is already on you right now. |
| `DISEASE/Candida/Prevent` | Prevent | Careful antibiotic use. Killing your good bacteria lets Candida bloom. |
| `DISEASE/Candida/Treat` | Treat | Antifungals. The classic OPPORTUNIST. |
| `DISEASE/Candida/CanInfect` | Can infect (game simplification) | In the game, this disease can damage any organ. |

### Scabies

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Scabies/Discovered` | Discovered | The mite was seen under a microscope in 1687. Making scabies one of the FIRST diseases ever proven to have a specific cause. |
| `DISEASE/Scabies/Causes` | Causes | A mite that burrows into your skin and lays eggs. The unbearable itch is an ALLERGIC reaction to it. Your own immune system causing the misery. |
| `DISEASE/Scabies/Found` | Found | Worldwide; ~200 million people at any moment. Spreads by prolonged skin-to-skin contact and shared bedding. |
| `DISEASE/Scabies/Prevent` | Prevent | Treat the whole household at once, and wash all bedding. |
| `DISEASE/Scabies/Treat` | Treat | Permethrin cream or ivermectin. Cheap and curable. But it keeps coming back if only one person is treated. |
| `DISEASE/Scabies/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Bone Marrow. |

### Ringworm

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Ringworm/Discovered` | Discovered | Not a worm at all. A FUNGUS. The name comes from the ring-shaped rash. |
| `DISEASE/Ringworm/Causes` | Causes | A fungus digesting the keratin in your skin, hair and nails. |
| `DISEASE/Ringworm/Found` | Found | Everywhere. Spreads by touch, shared towels, and from animals. |
| `DISEASE/Ringworm/Prevent` | Prevent | Do not share towels or combs; keep skin dry. |
| `DISEASE/Ringworm/Treat` | Treat | Antifungal cream. The commonest fungal infection on Earth. And one of the most misnamed. |
| `DISEASE/Ringworm/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Lungs. |

### Impetigo

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Impetigo/Discovered` | Discovered | Streptococcus or Staphylococcus on the skin. |
| `DISEASE/Impetigo/Causes` | Causes | Golden crusted sores, mainly in children. Highly contagious by touch. Can lead to kidney damage. |
| `DISEASE/Impetigo/Found` | Found | Worldwide; common where it is hot and crowded. |
| `DISEASE/Impetigo/Prevent` | Prevent | Wash hands and cuts; do not share towels. |
| `DISEASE/Impetigo/Treat` | Treat | Antibiotic cream or tablets. |
| `DISEASE/Impetigo/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Heart, Kidneys. |

### Trachoma

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Trachoma/Discovered` | Discovered | Chlamydia trachomatis. The SAME species that causes the sexually transmitted infection, arriving by a completely different route. |
| `DISEASE/Trachoma/Causes` | Causes | Repeated infection scars the eyelid until the lashes turn INWARD and scrape the eye. Blindness comes slowly, over years. |
| `DISEASE/Trachoma/Found` | Found | The world's leading INFECTIOUS cause of blindness. India has fought a long campaign against it. |
| `DISEASE/Trachoma/Prevent` | Prevent | Face-washing and clean water. The 'SAFE' strategy. Flies spread it between children's eyes. |
| `DISEASE/Trachoma/Treat` | Treat | A single dose of azithromycin. Surgery for the eyelid. **A disease of poverty, cured by soap and water.** |
| `DISEASE/Trachoma/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Brain. |

### Conjunctivitis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Conjunctivitis/Discovered` | Discovered | Adenovirus. 'pink eye'. |
| `DISEASE/Conjunctivitis/Causes` | Causes | Red, weeping, gritty eyes. Astonishingly contagious: rub your eye, touch a door handle, and the next person has it. |
| `DISEASE/Conjunctivitis/Found` | Found | Worldwide; sweeps through schools. |
| `DISEASE/Conjunctivitis/Prevent` | Prevent | Wash hands. Do not share towels or pillows. |
| `DISEASE/Conjunctivitis/Treat` | Treat | Usually clears itself. A NAKED virus. No envelope, so it survives on surfaces for days and hand-gel works poorly on it. |
| `DISEASE/Conjunctivitis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Lungs. |

### Molluscum contagiosum

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Molluscum contagiosum/Discovered` | Discovered | A poxvirus. A distant cousin of smallpox. |
| `DISEASE/Molluscum contagiosum/Causes` | Causes | Small pearly bumps, spread by skin contact and shared towels. Harmless but stubborn. |
| `DISEASE/Molluscum contagiosum/Found` | Found | Worldwide; common in children. |
| `DISEASE/Molluscum contagiosum/Prevent` | Prevent | Do not share towels; cover the bumps. |
| `DISEASE/Molluscum contagiosum/Treat` | Treat | Usually clears on its own. But it can take a year. Your immune system gets there eventually. |
| `DISEASE/Molluscum contagiosum/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Lungs. |

### Endocarditis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Endocarditis/Discovered` | Discovered | Infection of the heart valves. Described by William Osler, 1885. |
| `DISEASE/Endocarditis/Causes` | Causes | Bacteria in the bloodstream settle on a HEART VALVE and build a colony there, where blood flow shields them from your immune cells. |
| `DISEASE/Endocarditis/Found` | Found | Worldwide. A risk after dental work, IV drug use, or a contaminated line. And after rheumatic fever has damaged a valve. |
| `DISEASE/Endocarditis/Prevent` | Prevent | Treat bloodstream infections early; look after damaged valves. |
| `DISEASE/Endocarditis/Treat` | Treat | Weeks of intravenous antibiotics; sometimes surgery to replace the valve. |
| `DISEASE/Endocarditis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Heart. |

### Gonorrhoea

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Gonorrhoea/Discovered` | Discovered | Bacterium found by Albert Neisser, 1879. |
| `DISEASE/Gonorrhoea/Causes` | Causes | Infects the reproductive tract; can spread to joints and heart valves. Often causes NO symptoms. So it spreads silently. |
| `DISEASE/Gonorrhoea/Found` | Found | Worldwide; about 82 million new cases a year. |
| `DISEASE/Gonorrhoea/Prevent` | Prevent | Condoms; testing and treating partners. |
| `DISEASE/Gonorrhoea/Treat` | Treat | Antibiotics. But it has now defeated almost every antibiotic we have. The WHO lists it as a PRIORITY superbug. This is antibiotic resistance happening in real time. |
| `DISEASE/Gonorrhoea/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Kidneys, Heart. |

### Chlamydia

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Chlamydia/Discovered` | Discovered | Chlamydia trachomatis. The same species that causes trachoma, the leading infectious cause of blindness. |
| `DISEASE/Chlamydia/Causes` | Causes | An INTRACELLULAR bacterium. It lives inside your cells, where antibodies struggle to reach. Usually silent; can cause infertility. |
| `DISEASE/Chlamydia/Found` | Found | The commonest bacterial STI in the world. |
| `DISEASE/Chlamydia/Prevent` | Prevent | Condoms; routine screening. |
| `DISEASE/Chlamydia/Treat` | Treat | Antibiotics. Easy to cure. But only if you know you have it. |
| `DISEASE/Chlamydia/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Kidneys. |

### Genital herpes

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Genital herpes/Discovered` | Discovered | Herpes simplex virus type 2. |
| `DISEASE/Genital herpes/Causes` | Causes | Like a cold sore, it retreats into your NERVES and hides there for life. Antibodies cannot follow it in. |
| `DISEASE/Genital herpes/Found` | Found | Worldwide; extremely common. |
| `DISEASE/Genital herpes/Prevent` | Prevent | Condoms reduce but do not eliminate the risk. |
| `DISEASE/Genital herpes/Treat` | Treat | Antivirals control outbreaks. It is never cleared. A lifelong passenger. |
| `DISEASE/Genital herpes/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Brain. |

### Trichomoniasis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Trichomoniasis/Discovered` | Discovered | A single-celled protozoan parasite, described 1836. |
| `DISEASE/Trichomoniasis/Causes` | Causes | The commonest curable STI on Earth. Often silent. |
| `DISEASE/Trichomoniasis/Found` | Found | Worldwide. Around 156 million cases a year. |
| `DISEASE/Trichomoniasis/Prevent` | Prevent | Condoms; treating partners. |
| `DISEASE/Trichomoniasis/Treat` | Treat | A single course of metronidazole cures it. |
| `DISEASE/Trichomoniasis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Kidneys. |

### Hepatitis D

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Hepatitis D/Discovered` | Discovered | Identified 1977. The strangest virus in this deck. |
| `DISEASE/Hepatitis D/Causes` | Causes | It is INCOMPLETE. It cannot infect you on its own: it can ONLY survive if Hepatitis B is already there, because it borrows Hep B's outer coat. A virus that parasitises another virus. |
| `DISEASE/Hepatitis D/Found` | Found | Wherever Hepatitis B is; the most severe form of viral hepatitis. |
| `DISEASE/Hepatitis D/Prevent` | Prevent | The Hepatitis B vaccine ALSO prevents Hepatitis D. Block the host and the passenger cannot land. |
| `DISEASE/Hepatitis D/Treat` | Treat | Hard to treat. Prevention through the Hep B vaccine is the real answer. |
| `DISEASE/Hepatitis D/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Liver. |

### Transfusion malaria

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Transfusion malaria/Discovered` | Discovered | Malaria delivered straight into the bloodstream by transfused blood. |
| `DISEASE/Transfusion malaria/Causes` | Causes | It SKIPS the mosquito and the liver. The parasites arrive already inside red blood cells, so there is no liver stage and nothing hides there to come back later. |
| `DISEASE/Transfusion malaria/Found` | Found | Anywhere blood is not properly screened. |
| `DISEASE/Transfusion malaria/Prevent` | Prevent | Screening donated blood. Which is why blood banks test every unit. |
| `DISEASE/Transfusion malaria/Treat` | Treat | Antimalarials. This is why safe transfusion is a public-health issue, not just a hospital one. |
| `DISEASE/Transfusion malaria/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Spleen, Brain. |

### Catheter sepsis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Catheter sepsis/Discovered` | Discovered | A fungal bloodstream infection from a drip line or catheter. |
| `DISEASE/Catheter sepsis/Causes` | Causes | Candida travelling up a plastic tube straight into your blood, bypassing every barrier you have. |
| `DISEASE/Catheter sepsis/Found` | Found | Hospitals worldwide. One of the commonest hospital-acquired infections. |
| `DISEASE/Catheter sepsis/Prevent` | Prevent | Sterile technique; remove lines as soon as they are not needed. |
| `DISEASE/Catheter sepsis/Treat` | Treat | Antifungals. A reminder that medicine itself can open a door. |
| `DISEASE/Catheter sepsis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage any organ. |

### Cannula infection

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Cannula infection/Discovered` | Discovered | Bacteria entering through a drip needle. |
| `DISEASE/Cannula infection/Causes` | Causes | Staph from the skin, pushed straight into the bloodstream by a needle. Can seed the heart valves. |
| `DISEASE/Cannula infection/Found` | Found | Hospitals worldwide. |
| `DISEASE/Cannula infection/Prevent` | Prevent | Clean the skin; change the line; wash hands. |
| `DISEASE/Cannula infection/Treat` | Treat | Antibiotics. And remove the line. |
| `DISEASE/Cannula infection/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Heart, Bone Marrow. |

### Tetanus toxin

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Tetanus toxin/Discovered` | Discovered | Isolated 1890. |
| `DISEASE/Tetanus toxin/Causes` | Causes | Not alive. Locks the muscles rigid. It does not reproduce. It simply poisons. |
| `DISEASE/Tetanus toxin/Found` | Found | Released by tetanus bacteria in a wound. |
| `DISEASE/Tetanus toxin/Prevent` | Prevent | Tetanus vaccine trains you to make ANTITOXIN. |
| `DISEASE/Tetanus toxin/Treat` | Treat | Only antibodies can neutralise it. No cell can eat a toxin. |
| `DISEASE/Tetanus toxin/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Brain. |

### Cholera toxin

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Cholera toxin/Discovered` | Discovered | The reason cholera kills. |
| `DISEASE/Cholera toxin/Causes` | Causes | Not alive. Forces gut cells to pump out water; the kidneys fail from dehydration. |
| `DISEASE/Cholera toxin/Found` | Found | Released by cholera bacteria. |
| `DISEASE/Cholera toxin/Prevent` | Prevent | Clean water. |
| `DISEASE/Cholera toxin/Treat` | Treat | Rehydration; antibodies neutralise the toxin. |
| `DISEASE/Cholera toxin/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Kidneys. |

### Clostridial toxin

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Clostridial toxin/Discovered` | Discovered | The toxin of gas gangrene. |
| `DISEASE/Clostridial toxin/Causes` | Causes | Not alive. Destroys tissue and poisons the kidneys and liver. |
| `DISEASE/Clostridial toxin/Found` | Found | Deep dirty wounds. |
| `DISEASE/Clostridial toxin/Prevent` | Prevent | Clean wounds promptly. |
| `DISEASE/Clostridial toxin/Treat` | Treat | Antitoxin, surgery, antibiotics. |
| `DISEASE/Clostridial toxin/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Kidneys, Liver. |

### Diphtheria toxin

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Diphtheria toxin/Discovered` | Discovered | The toxin von Behring made the first antitoxin against. |
| `DISEASE/Diphtheria toxin/Causes` | Causes | Not alive. Poisons the HEART muscle directly. |
| `DISEASE/Diphtheria toxin/Found` | Found | Released by diphtheria bacteria. |
| `DISEASE/Diphtheria toxin/Prevent` | Prevent | DPT vaccine. |
| `DISEASE/Diphtheria toxin/Treat` | Treat | Antitoxin. Antibodies, urgently. |
| `DISEASE/Diphtheria toxin/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Heart. |

### Anthrax toxin

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Anthrax toxin/Discovered` | Discovered | Three proteins that work together: one carries the other two into your cells. |
| `DISEASE/Anthrax toxin/Causes` | Causes | Not alive. Stops the heart and blood vessels working, and floods the tissues with fluid. |
| `DISEASE/Anthrax toxin/Found` | Found | Released by anthrax bacteria as they multiply. |
| `DISEASE/Anthrax toxin/Prevent` | Prevent | The anthrax vaccine trains you to make antibodies against the carrier protein. |
| `DISEASE/Anthrax toxin/Treat` | Treat | Antitoxin with antibiotics. Killing the bacteria does not remove toxin already made. |
| `DISEASE/Anthrax toxin/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Heart, Liver. |

### Shingles

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Shingles/Discovered` | Discovered | Recognised as reactivated chickenpox, 1953. |
| `DISEASE/Shingles/Causes` | Causes | The chickenpox virus hid in your nerves for decades and re-emerged. |
| `DISEASE/Shingles/Found` | Found | Anyone who has had chickenpox. |
| `DISEASE/Shingles/Prevent` | Prevent | Shingles vaccine. |
| `DISEASE/Shingles/Treat` | Treat | Antivirals. Proof that some viruses never truly leave. |
| `DISEASE/Shingles/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Brain. |

### Dengue (ADE)

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Dengue (ADE)/Discovered` | Discovered | Antibody-dependent enhancement, described in the 1970s. |
| `DISEASE/Dengue (ADE)/Causes` | Causes | Your antibodies from a PREVIOUS dengue do not neutralise this serotype. They HELP it into your cells. |
| `DISEASE/Dengue (ADE)/Found` | Found | Tropics. |
| `DISEASE/Dengue (ADE)/Prevent` | Prevent | Mosquito control. This is exactly why a dengue vaccine is so hard to make. |
| `DISEASE/Dengue (ADE)/Treat` | Treat | Antibodies will NOT work here. Use cells. |
| `DISEASE/Dengue (ADE)/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Liver, Bone Marrow. |

### Malaria (relapse)

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Malaria (relapse)/Discovered` | Discovered | Hypnozoites described 1982. |
| `DISEASE/Malaria (relapse)/Causes` | Causes | A dormant form of P. vivax slept in your liver and woke months later. From nothing. |
| `DISEASE/Malaria (relapse)/Found` | Found | Wherever P. vivax occurs, including India. |
| `DISEASE/Malaria (relapse)/Prevent` | Prevent | Finish the full course of primaquine to clear the liver. |
| `DISEASE/Malaria (relapse)/Treat` | Treat | A second drug is needed specifically for the liver forms. |
| `DISEASE/Malaria (relapse)/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Liver. |

### Tuberculosis (reactivated)

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Tuberculosis (reactivated)/Discovered` | Discovered | Latency has been known since the 19th century. |
| `DISEASE/Tuberculosis (reactivated)/Causes` | Causes | TB you thought you had beaten was only sleeping. It woke when your defences fell. |
| `DISEASE/Tuberculosis (reactivated)/Found` | Found | About a quarter of the world carries latent TB. |
| `DISEASE/Tuberculosis (reactivated)/Prevent` | Prevent | Treat latent TB in high-risk people. |
| `DISEASE/Tuberculosis (reactivated)/Treat` | Treat | Months of combination antibiotics. |
| `DISEASE/Tuberculosis (reactivated)/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Lungs. |

### Pneumococcal pneumonia

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Pneumococcal pneumonia/Discovered` | Discovered | Streptococcus pneumoniae, 1881. |
| `DISEASE/Pneumococcal pneumonia/Causes` | Causes | Moves into lungs stripped bare by influenza. This. Not the flu itself. Killed most victims in 1918. |
| `DISEASE/Pneumococcal pneumonia/Found` | Found | Worldwide. |
| `DISEASE/Pneumococcal pneumonia/Prevent` | Prevent | Pneumococcal and flu vaccines. |
| `DISEASE/Pneumococcal pneumonia/Treat` | Treat | Antibiotics. |
| `DISEASE/Pneumococcal pneumonia/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Lungs. |

### Kyasanur forest disease

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Kyasanur forest disease/Discovered` | Discovered | Found in 1957 in Karnataka's Kyasanur forest, after monkeys there began to die. |
| `DISEASE/Kyasanur forest disease/Causes` | Causes | Sudden fever, headache and bleeding; some people get a second phase that inflames the brain. |
| `DISEASE/Kyasanur forest disease/Found` | Found | Forests of the Western Ghats in India, spread by tick bites; also called monkey fever. |
| `DISEASE/Kyasanur forest disease/Prevent` | Prevent | Avoid tick bites in the forest with long clothes and repellent; better vaccines are being made. |
| `DISEASE/Kyasanur forest disease/Treat` | Treat | No drug kills the virus; hospital care, fluids and support. |
| `DISEASE/Kyasanur forest disease/Fact` | Card fact | Dead monkeys in the forest warn villagers that it is near. |
| `DISEASE/Kyasanur forest disease/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Liver, Brain. |

### Chandipura encephalitis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Chandipura encephalitis/Discovered` | Discovered | Virus first found in 1965 in Chandipura, a village in Maharashtra. |
| `DISEASE/Chandipura encephalitis/Causes` | Causes | High fever, vomiting and fits; it can kill a child within two or three days. |
| `DISEASE/Chandipura encephalitis/Found` | Found | Central and western India, spread by sandfly bites; children under 15 are most at risk. |
| `DISEASE/Chandipura encephalitis/Prevent` | Prevent | Keep sandflies out: fill cracks in mud walls, spray insecticide and sleep under nets. |
| `DISEASE/Chandipura encephalitis/Treat` | Treat | No drug or vaccine yet; fast hospital care saves lives. |
| `DISEASE/Chandipura encephalitis/Fact` | Card fact | Its 2024 outbreak in Gujarat was India's largest in 20 years. |
| `DISEASE/Chandipura encephalitis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Brain. |

### MERS

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/MERS/Discovered` | Discovered | A new coronavirus, found in Saudi Arabia in 2012. |
| `DISEASE/MERS/Causes` | Causes | Fever, cough and breathlessness; severe pneumonia, sometimes kidney failure. |
| `DISEASE/MERS/Found` | Found | The Arabian Peninsula; it passes from camels to people, and between people in hospitals. |
| `DISEASE/MERS/Prevent` | Prevent | Avoid raw camel milk and sick camels; hospitals keep patients apart. |
| `DISEASE/MERS/Treat` | Treat | No drug or vaccine; hospital care for the lungs and kidneys. |
| `DISEASE/MERS/Fact` | Card fact | About one in three people known to have caught it have died. |
| `DISEASE/MERS/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Lungs, Kidneys. |

### Human metapneumovirus

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Human metapneumovirus/Discovered` | Discovered | Found in the Netherlands in 2001, though it had been infecting people for decades. |
| `DISEASE/Human metapneumovirus/Causes` | Causes | Cough, runny nose and fever; it can cause pneumonia in babies and older people. |
| `DISEASE/Human metapneumovirus/Found` | Found | Worldwide, mostly in late winter and spring. |
| `DISEASE/Human metapneumovirus/Prevent` | Prevent | Wash hands and cover coughs; there is no vaccine yet. |
| `DISEASE/Human metapneumovirus/Treat` | Treat | Rest and fluids; oxygen in hospital if breathing is hard. |
| `DISEASE/Human metapneumovirus/Fact` | Card fact | Nearly every child has caught it by the age of five. |
| `DISEASE/Human metapneumovirus/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Lungs. |

### Fifth disease

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Fifth disease/Discovered` | Discovered | Parvovirus B19 was found by chance in 1975, in a blood sample labelled B19. |
| `DISEASE/Fifth disease/Causes` | Causes | Bright red cheeks and a lacy rash; it stops the marrow making red blood cells for a while. |
| `DISEASE/Fifth disease/Found` | Found | Worldwide, mostly in school children in late winter and spring. |
| `DISEASE/Fifth disease/Prevent` | Prevent | Wash hands; it can harm an unborn baby, so a pregnant woman who meets it should see a doctor. |
| `DISEASE/Fifth disease/Treat` | Treat | Usually none is needed; a blood transfusion if red cells fall too low. |
| `DISEASE/Fifth disease/Fact` | Card fact | Named because it was fifth on an old list of childhood rashes. |
| `DISEASE/Fifth disease/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Bone Marrow. |

### Walking pneumonia

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Walking pneumonia/Discovered` | Discovered | Mycoplasma pneumoniae was shown to be a bacterium in 1962. |
| `DISEASE/Walking pneumonia/Causes` | Causes | A slow cough, sore throat and tiredness; people are ill but often still walking about. |
| `DISEASE/Walking pneumonia/Found` | Found | Worldwide, spreading in schools and families, with outbreaks every few years. |
| `DISEASE/Walking pneumonia/Prevent` | Prevent | Cover coughs and wash hands; there is no vaccine. |
| `DISEASE/Walking pneumonia/Treat` | Treat | Antibiotics such as azithromycin. Penicillin does not work on it. |
| `DISEASE/Walking pneumonia/Fact` | Card fact | It has no cell wall, so penicillin has nothing to attack. |
| `DISEASE/Walking pneumonia/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Lungs. |

### Q fever

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Q fever/Discovered` | Discovered | Named in Australia in 1935; Q stood for query, because its cause was unknown. |
| `DISEASE/Q fever/Causes` | Causes | Fever, headache, pneumonia or hepatitis; a lasting infection can damage heart valves. |
| `DISEASE/Q fever/Found` | Found | Worldwide, near cattle, sheep and goats; caught by breathing dust from their birth fluids. |
| `DISEASE/Q fever/Prevent` | Prevent | Take care around animal births; a vaccine is used in Australia. |
| `DISEASE/Q fever/Treat` | Treat | Antibiotics, mainly doxycycline; many months of them if the heart is infected. |
| `DISEASE/Q fever/Fact` | Card fact | Breathing in just one bacterium may be enough to catch it. |
| `DISEASE/Q fever/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Lungs, Liver, Heart. |

### Melioidosis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Melioidosis/Discovered` | Discovered | Described in 1911 in Rangoon, Burma, by Alfred Whitmore and C. S. Krishnaswami. |
| `DISEASE/Melioidosis/Causes` | Causes | Fever, pneumonia and abscesses in the liver and spleen; it can lie hidden for years. |
| `DISEASE/Melioidosis/Found` | Found | Wet soil and water across South and Southeast Asia, India included; cases rise after monsoon rains. |
| `DISEASE/Melioidosis/Prevent` | Prevent | Wear boots and gloves in wet soil, above all if you have diabetes. |
| `DISEASE/Melioidosis/Treat` | Treat | Weeks of strong antibiotics in hospital, then months of tablets. |
| `DISEASE/Melioidosis/Fact` | Card fact | India is thought to have more cases than any other country. |
| `DISEASE/Melioidosis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Lungs, Liver, Spleen. |

### Epidemic typhus

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Epidemic typhus/Discovered` | Discovered | Charles Nicolle showed in 1909 that body lice spread it, and won a Nobel Prize. |
| `DISEASE/Epidemic typhus/Causes` | Causes | High fever, a rash and confusion; untreated, it can kill. |
| `DISEASE/Epidemic typhus/Found` | Found | Cold, crowded places where clothes cannot be washed: wars, prisons and refugee camps. |
| `DISEASE/Epidemic typhus/Prevent` | Prevent | Get rid of body lice: wash clothes in hot water; this stops an epidemic. |
| `DISEASE/Epidemic typhus/Treat` | Treat | Antibiotics, mainly doxycycline, work fast. |
| `DISEASE/Epidemic typhus/Fact` | Card fact | In some wars it killed more soldiers than the fighting did. |
| `DISEASE/Epidemic typhus/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Brain, Heart. |

### Chinese liver fluke

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Chinese liver fluke/Discovered` | Discovered | First found in 1874 in Calcutta, in the bile ducts of a man who had died. |
| `DISEASE/Chinese liver fluke/Causes` | Causes | Lives in the bile ducts for decades; it can block them and lead to bile duct cancer. |
| `DISEASE/Chinese liver fluke/Found` | Found | East Asia, in China, Korea and Vietnam; caught by eating raw or undercooked freshwater fish. |
| `DISEASE/Chinese liver fluke/Prevent` | Prevent | Cook freshwater fish well. |
| `DISEASE/Chinese liver fluke/Treat` | Treat | Praziquantel kills the worms. |
| `DISEASE/Chinese liver fluke/Fact` | Card fact | The WHO's cancer agency lists it as a cause of cancer. |
| `DISEASE/Chinese liver fluke/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Liver. |

### Urinary infection (E. coli)

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Urinary infection (E. coli)/Discovered` | Discovered | Theodor Escherich described E. coli in 1885. It is the commonest cause of urinary infection. |
| `DISEASE/Urinary infection (E. coli)/Causes` | Causes | Gut bacteria that reach the urinary tract cause burning and the need to pass urine often. Left alone, they can climb to the kidneys. |
| `DISEASE/Urinary infection (E. coli)/Found` | Found | Worldwide and very common, above all in women and girls, whose urethra is short. |
| `DISEASE/Urinary infection (E. coli)/Prevent` | Prevent | Drink enough water, do not hold urine in, and wipe from front to back. |
| `DISEASE/Urinary infection (E. coli)/Treat` | Treat | A short course of antibiotics, chosen by a doctor. Resistance is rising. |
| `DISEASE/Urinary infection (E. coli)/Fact` | Card fact | About half of all women have at least one urinary infection in their lifetime. |
| `DISEASE/Urinary infection (E. coli)/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Kidneys. |

### Enterococcal infection

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Enterococcal infection/Discovered` | Discovered | Enterococci were first described in 1899, from the human gut. |
| `DISEASE/Enterococcal infection/Causes` | Causes | Harmless in the gut, they cause urinary, wound and bloodstream infections, and can settle on heart valves. |
| `DISEASE/Enterococcal infection/Found` | Found | Worldwide, mostly in hospitals, in people who are already ill. |
| `DISEASE/Enterococcal infection/Prevent` | Prevent | Hand washing in hospitals, and careful use of antibiotics and catheters. |
| `DISEASE/Enterococcal infection/Treat` | Treat | Antibiotics. Some strains, called VRE, resist even vancomycin, a drug kept for when others fail. |
| `DISEASE/Enterococcal infection/Fact` | Card fact | It is tough enough to survive for days on hospital surfaces. |
| `DISEASE/Enterococcal infection/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Kidneys, Heart. |

### Klebsiella pneumonia

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Klebsiella pneumonia/Discovered` | Discovered | Described by Carl Friedländer in 1882, and named after Edwin Klebs. |
| `DISEASE/Klebsiella pneumonia/Causes` | Causes | It lives in the gut and the throat. In the lungs it causes a severe pneumonia with thick, dark red sputum. |
| `DISEASE/Klebsiella pneumonia/Found` | Found | Worldwide, above all in hospitals, and in people with diabetes or who drink heavily. |
| `DISEASE/Klebsiella pneumonia/Prevent` | Prevent | Hand washing, clean equipment in hospitals, and careful antibiotic use. |
| `DISEASE/Klebsiella pneumonia/Treat` | Treat | Antibiotics. Some strains now resist nearly all of them, so the WHO lists it as a priority. |
| `DISEASE/Klebsiella pneumonia/Fact` | Card fact | Some hospital strains resist carbapenems, among the strongest antibiotics we have. |
| `DISEASE/Klebsiella pneumonia/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Lungs. |

### Abdominal abscess

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Abdominal abscess/Discovered` | Discovered | A pocket of pus inside the belly, made by the gut's own bacteria. |
| `DISEASE/Abdominal abscess/Causes` | Causes | When the gut is torn or bursts, as with a burst appendix, its bacteria escape and wall themselves off in a pocket of pus, in the belly or the liver. |
| `DISEASE/Abdominal abscess/Found` | Found | Worldwide, after a burst appendix, bowel surgery or an injury. |
| `DISEASE/Abdominal abscess/Prevent` | Prevent | Treat appendicitis early, before the appendix bursts. |
| `DISEASE/Abdominal abscess/Treat` | Treat | The pus is drained, often with a needle guided by a scan, and antibiotics are given. |
| `DISEASE/Abdominal abscess/Fact` | Card fact | Most are caused by several kinds of gut bacteria at once, many of which cannot live in oxygen. |
| `DISEASE/Abdominal abscess/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Liver. |

### Line infection (Staph epidermidis)

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Line infection (Staph epidermidis)/Discovered` | Discovered | Staphylococcus epidermidis lives on everyone's skin. Friedrich Rosenbach told it apart from Staphylococcus aureus in 1884. |
| `DISEASE/Line infection (Staph epidermidis)/Causes` | Causes | Harmless on the skin, it rides a drip line or an implant into the body, coats it in a slimy film, and reaches the blood and the heart valves. |
| `DISEASE/Line infection (Staph epidermidis)/Found` | Found | Worldwide, and one of the commonest causes of infection from hospital drips and implants. |
| `DISEASE/Line infection (Staph epidermidis)/Prevent` | Prevent | Clean the skin and hands before a line goes in, and take lines out when they are no longer needed. |
| `DISEASE/Line infection (Staph epidermidis)/Treat` | Treat | Antibiotics, and often taking out the infected line or implant. |
| `DISEASE/Line infection (Staph epidermidis)/Fact` | Card fact | Its slimy coat, a biofilm, shields it from antibodies and antibiotics alike. |
| `DISEASE/Line infection (Staph epidermidis)/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Heart. |

### Endocarditis from mouth bacteria

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Endocarditis from mouth bacteria/Discovered` | Discovered | Streptococci that live in everyone's mouth, such as Streptococcus mitis and Streptococcus sanguinis. |
| `DISEASE/Endocarditis from mouth bacteria/Causes` | Causes | Bleeding gums let mouth bacteria into the blood. Most are cleared, but on a damaged heart valve they settle and grow slowly. |
| `DISEASE/Endocarditis from mouth bacteria/Found` | Found | Worldwide, more likely with bad teeth and gums, or a valve already damaged by rheumatic fever. |
| `DISEASE/Endocarditis from mouth bacteria/Prevent` | Prevent | Brush, clean between your teeth and see a dentist. People with damaged valves may be given antibiotics before dental work. |
| `DISEASE/Endocarditis from mouth bacteria/Treat` | Treat | Weeks of intravenous antibiotics, and sometimes surgery on the valve. |
| `DISEASE/Endocarditis from mouth bacteria/Fact` | Card fact | Even brushing your teeth puts a few mouth bacteria into your blood for a few minutes. |
| `DISEASE/Endocarditis from mouth bacteria/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Heart. |

### River blindness

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/River blindness/Discovered` | Discovered | Onchocerca volvulus, a roundworm. Robert Blacklock showed in 1926 that blackflies carry it. |
| `DISEASE/River blindness/Causes` | Causes | Blackflies that breed by fast rivers bite and leave larvae in the skin. The adult worms live in lumps under the skin and release millions of tiny young worms, which cause terrible itching and, when they die in the eye, scarring and blindness. |
| `DISEASE/River blindness/Found` | Found | Mostly in Africa, near fast-flowing rivers, with small pockets in Yemen and South America. It is not found in India. |
| `DISEASE/River blindness/Prevent` | Prevent | Whole communities take ivermectin once or twice a year, which stops the young worms. Long sleeves and repellent keep blackflies off. |
| `DISEASE/River blindness/Treat` | Treat | Ivermectin kills the young worms. Doxycycline slowly kills the adults, by killing the bacteria they need to live. |
| `DISEASE/River blindness/Fact` | Card fact | The drug that treats it, ivermectin, won its discoverers the 2015 Nobel Prize in Physiology or Medicine. |
| `DISEASE/River blindness/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Eyes. |

### Fungal keratitis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Fungal keratitis/Discovered` | Discovered | Fusarium and Aspergillus moulds. Theodor Leber described the first case in 1879. |
| `DISEASE/Fungal keratitis/Causes` | Causes | A scratch on the eye from a leaf, a stalk or crop dust lets mould in. It grows into the clear front of the eye, the cornea, and leaves a white scar that blocks sight. |
| `DISEASE/Fungal keratitis/Found` | Found | Worldwide in warm, damp places, and very common in India, above all among farmers at harvest time. |
| `DISEASE/Fungal keratitis/Prevent` | Prevent | Protect the eyes when harvesting, and see an eye doctor at once after any eye injury instead of using home remedies or steroid drops. |
| `DISEASE/Fungal keratitis/Treat` | Treat | Antifungal eye drops, such as natamycin, for weeks. If the cornea is badly damaged, a corneal transplant. |
| `DISEASE/Fungal keratitis/Fact` | Card fact | In South India, fungi cause between a third and a half of all infected sores on the cornea. |
| `DISEASE/Fungal keratitis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Eyes. |

### Acanthamoeba keratitis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Acanthamoeba keratitis/Discovered` | Discovered | Acanthamoeba, a single-celled amoeba that lives freely in water and soil. The first cases were reported in the 1970s. |
| `DISEASE/Acanthamoeba keratitis/Causes` | Causes | It gets under a contact lens and eats into the cornea, causing severe pain, redness and blurred sight, and can leave the eye scarred. |
| `DISEASE/Acanthamoeba keratitis/Found` | Found | Worldwide, almost always in people who wear contact lenses. |
| `DISEASE/Acanthamoeba keratitis/Prevent` | Prevent | Never rinse or store contact lenses in tap water, and never swim or shower in them. |
| `DISEASE/Acanthamoeba keratitis/Treat` | Treat | Antiseptic eye drops, used very often for weeks or months. Some eyes need a corneal transplant. |
| `DISEASE/Acanthamoeba keratitis/Fact` | Card fact | It hurts far more than the eye looks like it should, a clue doctors use to spot it. |
| `DISEASE/Acanthamoeba keratitis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Eyes. |

### Septic arthritis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Septic arthritis/Discovered` | Discovered | Staphylococcus aureus, most often. The Scottish surgeon Alexander Ogston found and named Staphylococcus in pus in the early 1880s. |
| `DISEASE/Septic arthritis/Causes` | Causes | Bacteria carried by the blood settle inside a joint, most often a knee or a hip. The joint swells, turns hot and hurts so much that a child will not move it or walk on it, and pus inside it can destroy the joint's smooth lining in days. |
| `DISEASE/Septic arthritis/Found` | Found | Worldwide, most often in children under 5 and in older adults. |
| `DISEASE/Septic arthritis/Prevent` | Prevent | Clean and cover cuts and boils. A child with a fever who suddenly will not use a leg or an arm needs a doctor the same day. |
| `DISEASE/Septic arthritis/Treat` | Treat | The pus is drained from the joint, with a needle or by surgery, and antibiotics are given into a vein and then by mouth for weeks. |
| `DISEASE/Septic arthritis/Fact` | Card fact | It is an emergency: a joint full of pus can be damaged for life within a few days. |
| `DISEASE/Septic arthritis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Bones and joints. |

### Osteomyelitis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Osteomyelitis/Discovered` | Discovered | Staphylococcus aureus, most often. The French surgeon Auguste Nélaton gave it its name, which means inflammation of the bone and its marrow, in 1844. |
| `DISEASE/Osteomyelitis/Causes` | Causes | Bacteria get into bone through an open fracture, an operation or a deep wound, or arrive through the blood. The bone becomes painful, swollen and hot, and a piece of it can die and keep the germs hidden from the body's defences. |
| `DISEASE/Osteomyelitis/Found` | Found | Worldwide. In children it most often starts from the blood in the long bones of the leg; in adults, after injuries and in the feet of people with diabetes. |
| `DISEASE/Osteomyelitis/Prevent` | Prevent | Clean deep wounds well and get open fractures treated quickly. People with diabetes should check their feet every day. |
| `DISEASE/Osteomyelitis/Treat` | Treat | Antibiotics for 4 to 6 weeks or longer, and sometimes surgery to remove dead bone. |
| `DISEASE/Osteomyelitis/Fact` | Card fact | A piece of dead bone in an infection is called a sequestrum. Germs hide in it where antibiotics cannot reach, which is why surgery is sometimes needed to cure it. |
| `DISEASE/Osteomyelitis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Bones and joints. |

### Mycetoma

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Mycetoma/Discovered` | Discovered | Fungi such as Madurella mycetomatis, and some bacteria. John Gill described it in Madurai, in India, in 1842, which is why it is also called Madura foot. |
| `DISEASE/Mycetoma/Causes` | Causes | A thorn or a splinter pushes the fungus under the skin of the foot. Over months and years a painless lump grows, opens into small holes that leak grains, and spreads into the bone. |
| `DISEASE/Mycetoma/Found` | Found | Hot, dry places in a band across Africa, the Middle East, India and Latin America, called the mycetoma belt. Most patients are young men who work barefoot on farms. |
| `DISEASE/Mycetoma/Prevent` | Prevent | Wear shoes or sandals when walking or working in fields. |
| `DISEASE/Mycetoma/Treat` | Treat | Antifungal medicines taken for a year or more, often with surgery to remove the lump. Found late, the foot may have to be amputated. |
| `DISEASE/Mycetoma/Fact` | Card fact | In 2016 the World Health Organization added mycetoma to its list of neglected tropical diseases. |
| `DISEASE/Mycetoma/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Bones and joints. |

### Group B strep sepsis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Group B strep sepsis/Discovered` | Discovered | Group B Streptococcus, Streptococcus agalactiae. In 1933 the American scientist Rebecca Lancefield sorted streptococci into groups by the sugars on their surface, and this one fell in group B. |
| `DISEASE/Group B strep sepsis/Causes` | Causes | Between one and three pregnant women in ten carry it harmlessly in the gut and the birth canal. A baby can breathe it in or swallow it while being born, and within hours or days it can cause sepsis, pneumonia or meningitis. |
| `DISEASE/Group B strep sepsis/Found` | Found | Worldwide. It is one of the leading causes of serious infection in newborns in their first week of life. |
| `DISEASE/Group B strep sepsis/Prevent` | Prevent | Where mothers are tested late in pregnancy, those who carry it are given antibiotics into a vein during labour, which protects the baby. |
| `DISEASE/Group B strep sepsis/Treat` | Treat | Antibiotics such as penicillin, given into a vein in hospital, often with care in a newborn intensive care unit. |
| `DISEASE/Group B strep sepsis/Fact` | Card fact | Giving antibiotics during labour to mothers who carry it cut early group B strep disease in American newborns by about 80%. |
| `DISEASE/Group B strep sepsis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Lungs, Brain. |

### Neonatal herpes

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Neonatal herpes/Discovered` | Discovered | Herpes simplex virus, type 2 or type 1: the viruses of genital herpes and of cold sores. The two types were told apart in the 1960s. |
| `DISEASE/Neonatal herpes/Causes` | Causes | A baby catches it while being born, most often from a mother who caught genital herpes late in pregnancy. It can stay on the skin, the eyes and the mouth, or spread to the brain or through the whole body, which can kill without fast treatment. |
| `DISEASE/Neonatal herpes/Found` | Found | Worldwide, and rare: about 1 baby in 10,000. |
| `DISEASE/Neonatal herpes/Prevent` | Prevent | A mother with herpes sores when labour starts may be advised to give birth by caesarean section, and antiviral medicine late in pregnancy can prevent an outbreak. |
| `DISEASE/Neonatal herpes/Treat` | Treat | Aciclovir, an antiviral, given into a vein for two to three weeks. |
| `DISEASE/Neonatal herpes/Fact` | Card fact | A baby is at greatest risk when the mother catches herpes for the first time near the end of pregnancy, before her body has made antibodies to pass on. |
| `DISEASE/Neonatal herpes/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Skin, Eyes, Brain. |

### Newborn eye infection

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Newborn eye infection/Discovered` | Discovered | Bacteria a baby meets in the birth canal, most often the gonorrhoea and chlamydia bacteria. Doctors call it ophthalmia neonatorum. |
| `DISEASE/Newborn eye infection/Causes` | Causes | In the first weeks of life the eyelids swell and the eyes ooze pus. The gonorrhoea kind can eat through the clear front of the eye, the cornea, in days and blind the baby. |
| `DISEASE/Newborn eye infection/Found` | Found | Worldwide, and most common where mothers are not tested or treated for sexually transmitted infections. |
| `DISEASE/Newborn eye infection/Prevent` | Prevent | Testing and treating mothers during pregnancy, and, where it is the custom, antibiotic ointment in every newborn's eyes at birth. |
| `DISEASE/Newborn eye infection/Treat` | Treat | Antibiotics, by injection or by mouth, and the eyes washed clean. A baby with sticky, swollen eyes needs a doctor the same day. |
| `DISEASE/Newborn eye infection/Fact` | Card fact | In 1881 the German doctor Carl Credé showed that a drop of silver nitrate in every newborn's eyes almost ended this blindness in his hospital in Leipzig. |
| `DISEASE/Newborn eye infection/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Eyes. |

### Salmonella food poisoning

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Salmonella food poisoning/Discovered` | Discovered | Named after Daniel Salmon; his assistant Theobald Smith found it in pigs in 1885. |
| `DISEASE/Salmonella food poisoning/Causes` | Causes | Fever, cramps and diarrhoea a day or two after eating; in babies and old people it can reach the blood. |
| `DISEASE/Salmonella food poisoning/Found` | Found | Worldwide; from undercooked eggs and chicken, and from pet reptiles. |
| `DISEASE/Salmonella food poisoning/Prevent` | Prevent | Cook eggs and chicken well; wash hands after touching raw meat or reptiles. |
| `DISEASE/Salmonella food poisoning/Treat` | Treat | Fluids; most people are better within a week. Antibiotics only when it is severe. |
| `DISEASE/Salmonella food poisoning/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Gut. |

### Campylobacter

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Campylobacter/Discovered` | Discovered | Grown from stool only in the 1970s, once labs learned it needs little oxygen. |
| `DISEASE/Campylobacter/Causes` | Causes | Cramps, fever and often bloody diarrhoea. Rarely it is followed by a nerve paralysis, Guillain-Barré syndrome. |
| `DISEASE/Campylobacter/Found` | Found | Worldwide; mostly from undercooked chicken and unpasteurised milk. |
| `DISEASE/Campylobacter/Prevent` | Prevent | Cook chicken well, and keep raw chicken away from other food. |
| `DISEASE/Campylobacter/Treat` | Treat | Fluids; it usually clears within a week. |
| `DISEASE/Campylobacter/Fact` | Card fact | It is one of the most common causes of bacterial diarrhoea in the world. |
| `DISEASE/Campylobacter/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Gut. |

### Yersiniosis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Yersiniosis/Discovered` | Discovered | A cousin of the plague bacterium, first described in 1939. |
| `DISEASE/Yersiniosis/Causes` | Causes | Fever and belly pain that can look like appendicitis. |
| `DISEASE/Yersiniosis/Found` | Found | Mostly in cooler countries; from undercooked pork. It can grow even in the fridge. |
| `DISEASE/Yersiniosis/Prevent` | Prevent | Cook pork well; drink pasteurised milk. |
| `DISEASE/Yersiniosis/Treat` | Treat | It usually clears by itself; antibiotics when it is severe. |
| `DISEASE/Yersiniosis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Gut. |

### Seafood poisoning (Vibrio)

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Seafood poisoning (Vibrio)/Discovered` | Discovered | Found by Tsunesaburo Fujino in Osaka in 1950, after a meal of semi dried sardines made hundreds ill. |
| `DISEASE/Seafood poisoning (Vibrio)/Causes` | Causes | Watery diarrhoea and cramps within a day of eating. |
| `DISEASE/Seafood poisoning (Vibrio)/Found` | Found | Coastal waters worldwide, more in warm months; from raw or undercooked shellfish. |
| `DISEASE/Seafood poisoning (Vibrio)/Prevent` | Prevent | Cook shellfish well, especially oysters. |
| `DISEASE/Seafood poisoning (Vibrio)/Treat` | Treat | Fluids; it usually clears in about three days. |
| `DISEASE/Seafood poisoning (Vibrio)/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Gut. |

### C. difficile colitis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/C. difficile colitis/Discovered` | Discovered | Named difficile, difficult, in 1935, because it was so hard to grow. |
| `DISEASE/C. difficile colitis/Causes` | Causes | When antibiotics kill the gut's helpful bacteria, it takes over and its toxins inflame the colon. |
| `DISEASE/C. difficile colitis/Found` | Found | Worldwide, mostly in hospitals; its spores survive on surfaces for months. |
| `DISEASE/C. difficile colitis/Prevent` | Prevent | Use antibiotics only when they are needed; wash hands with soap and water, because alcohol gel does not kill the spores. |
| `DISEASE/C. difficile colitis/Treat` | Treat | Antibiotics that work on it stop it. |
| `DISEASE/C. difficile colitis/Fact` | Card fact | When it keeps coming back, doctors can cure it by giving healthy gut bacteria from a donor's stool. |
| `DISEASE/C. difficile colitis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Gut. |

### Cryptosporidiosis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Cryptosporidiosis/Discovered` | Discovered | Found in mice in 1907; known to make people ill only from 1976. |
| `DISEASE/Cryptosporidiosis/Causes` | Causes | Lives inside the cells lining the gut; weeks of watery diarrhoea, far worse in a weakened body. |
| `DISEASE/Cryptosporidiosis/Found` | Found | Worldwide, in water from pools and lakes. In 1993 it made about 400,000 people ill in one city, Milwaukee. |
| `DISEASE/Cryptosporidiosis/Prevent` | Prevent | Do not swallow pool or lake water; boil or filter drinking water. |
| `DISEASE/Cryptosporidiosis/Treat` | Treat | Fluids; a medicine called nitazoxanide helps some people. |
| `DISEASE/Cryptosporidiosis/Fact` | Card fact | It can survive for days in properly chlorinated pool water. |
| `DISEASE/Cryptosporidiosis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Gut. |

### Cyclosporiasis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Cyclosporiasis/Discovered` | Discovered | First seen in people in Papua New Guinea in the 1970s, and named in the 1990s; outbreaks in 1996 were traced to imported raspberries. |
| `DISEASE/Cyclosporiasis/Causes` | Causes | Lives inside the cells of the gut; long watery diarrhoea and tiredness. |
| `DISEASE/Cyclosporiasis/Found` | Found | Tropical countries, and on fresh produce sent around the world. |
| `DISEASE/Cyclosporiasis/Prevent` | Prevent | Wash fresh fruit and vegetables; drink safe water. |
| `DISEASE/Cyclosporiasis/Treat` | Treat | An antibiotic, co-trimoxazole, cures it. |
| `DISEASE/Cyclosporiasis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Gut. |

### Adenovirus diarrhoea

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Adenovirus diarrhoea/Discovered` | Discovered | Adenoviruses were found in adenoid tissue in 1953; two of their types infect the gut. |
| `DISEASE/Adenovirus diarrhoea/Causes` | Causes | Diarrhoea in young children that can last a week or more. |
| `DISEASE/Adenovirus diarrhoea/Found` | Found | Worldwide, mostly in children under two. |
| `DISEASE/Adenovirus diarrhoea/Prevent` | Prevent | Wash hands and clean surfaces. |
| `DISEASE/Adenovirus diarrhoea/Treat` | Treat | Fluids; it clears by itself. |
| `DISEASE/Adenovirus diarrhoea/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Gut. |

### Astrovirus diarrhoea

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Astrovirus diarrhoea/Discovered` | Discovered | Seen under the electron microscope in 1975, and named for its star shape. |
| `DISEASE/Astrovirus diarrhoea/Causes` | Causes | Mild watery diarrhoea, mostly in young children and the elderly. |
| `DISEASE/Astrovirus diarrhoea/Found` | Found | Worldwide. |
| `DISEASE/Astrovirus diarrhoea/Prevent` | Prevent | Wash hands; eat safe food and drink safe water. |
| `DISEASE/Astrovirus diarrhoea/Treat` | Treat | Fluids; it clears in a few days. |
| `DISEASE/Astrovirus diarrhoea/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Gut. |

### Pinworm

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Pinworm/Discovered` | Discovered | Known since ancient times; its eggs have been found in human remains thousands of years old. |
| `DISEASE/Pinworm/Causes` | Causes | The females crawl out at night to lay eggs around the bottom, which itches. |
| `DISEASE/Pinworm/Found` | Found | Worldwide; in many countries the commonest worm in children. |
| `DISEASE/Pinworm/Prevent` | Prevent | Wash hands, keep nails short, wash bedding. |
| `DISEASE/Pinworm/Treat` | Treat | One deworming tablet, repeated after two weeks, for the whole family. |
| `DISEASE/Pinworm/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Gut. |

### Hydatid disease

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Hydatid disease/Discovered` | Discovered | Hippocrates described livers filled with water, which were its cysts. |
| `DISEASE/Hydatid disease/Causes` | Causes | Larvae grow into slowly swelling cysts in the liver and lungs over years. |
| `DISEASE/Hydatid disease/Found` | Found | Where dogs live alongside sheep and cattle; caught from eggs in dog faeces. |
| `DISEASE/Hydatid disease/Prevent` | Prevent | Deworm dogs, do not feed them raw offal, and wash hands. |
| `DISEASE/Hydatid disease/Treat` | Treat | Surgery and antiparasitic drugs. |
| `DISEASE/Hydatid disease/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Liver, Lungs. |

### Sheep liver fluke

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Sheep liver fluke/Discovered` | Discovered | The first fluke whose life cycle was worked out, through a snail, in the 1880s. |
| `DISEASE/Sheep liver fluke/Causes` | Causes | Young flukes burrow through the liver to reach the bile ducts. |
| `DISEASE/Sheep liver fluke/Found` | Found | Where sheep and cattle graze; from watercress and other plants grown in water. |
| `DISEASE/Sheep liver fluke/Prevent` | Prevent | Do not eat raw watercress from fields where animals graze. |
| `DISEASE/Sheep liver fluke/Treat` | Treat | Triclabendazole kills them. |
| `DISEASE/Sheep liver fluke/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Liver. |

### Lung fluke

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Lung fluke/Discovered` | Discovered | Found in a human lung in Taiwan in 1879. |
| `DISEASE/Lung fluke/Causes` | Causes | Lives in the lungs; the cough brings up blood and can be mistaken for tuberculosis. |
| `DISEASE/Lung fluke/Found` | Found | Asia, Africa and the Americas, India's north east among them; from raw crabs and crayfish. |
| `DISEASE/Lung fluke/Prevent` | Prevent | Cook crabs and crayfish well. |
| `DISEASE/Lung fluke/Treat` | Treat | Praziquantel kills them. |
| `DISEASE/Lung fluke/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Lungs. |

### Anisakiasis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Anisakiasis/Discovered` | Discovered | Recognised in the Netherlands in 1960, from lightly salted herring. |
| `DISEASE/Anisakiasis/Causes` | Causes | Larvae burrow into the stomach wall within hours, causing sharp pain. |
| `DISEASE/Anisakiasis/Found` | Found | Where raw or lightly cooked sea fish is eaten, as in sushi. |
| `DISEASE/Anisakiasis/Prevent` | Prevent | Cook fish, or freeze it first, which kills the larvae. |
| `DISEASE/Anisakiasis/Treat` | Treat | Doctors pull the larva out with a camera tube passed down the throat. |
| `DISEASE/Anisakiasis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Gut. |

### Strongyloidiasis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Strongyloidiasis/Discovered` | Discovered | Found in French soldiers in Vietnam in 1876. |
| `DISEASE/Strongyloidiasis/Causes` | Causes | It can reinfect the same person for decades, and grow out of control in a weakened body. |
| `DISEASE/Strongyloidiasis/Found` | Found | Warm, damp places; larvae in the soil burrow through bare skin. |
| `DISEASE/Strongyloidiasis/Prevent` | Prevent | Wear shoes; use toilets. |
| `DISEASE/Strongyloidiasis/Treat` | Treat | Ivermectin kills it. |
| `DISEASE/Strongyloidiasis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Gut, Lungs. |

### Fish tapeworm

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Fish tapeworm/Discovered` | Discovered | The longest tapeworm of people; it can grow over 10 metres. |
| `DISEASE/Fish tapeworm/Causes` | Causes | Lives in the gut and can take the body's vitamin B12, causing anaemia. |
| `DISEASE/Fish tapeworm/Found` | Found | Where raw freshwater fish is eaten, around lakes in cooler countries. |
| `DISEASE/Fish tapeworm/Prevent` | Prevent | Cook fish, or deep freeze it first. |
| `DISEASE/Fish tapeworm/Treat` | Treat | Praziquantel kills it. |
| `DISEASE/Fish tapeworm/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Gut. |

### Rat lungworm meningitis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Rat lungworm meningitis/Discovered` | Discovered | Found in rats in Canton, China, in 1935, and first seen in a person in 1945. |
| `DISEASE/Rat lungworm meningitis/Causes` | Causes | Larvae wander into the brain and cause meningitis. |
| `DISEASE/Rat lungworm meningitis/Found` | Found | Asia and the Pacific; from raw snails and slugs, or vegetables they have crawled on. |
| `DISEASE/Rat lungworm meningitis/Prevent` | Prevent | Do not eat raw snails; wash vegetables. |
| `DISEASE/Rat lungworm meningitis/Treat` | Treat | Medicines to ease the swelling; the larvae usually die by themselves. |
| `DISEASE/Rat lungworm meningitis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Brain. |

### Brain-eating amoeba

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Brain-eating amoeba/Discovered` | Discovered | First described in Australia in 1965, by Malcolm Fowler. |
| `DISEASE/Brain-eating amoeba/Causes` | Causes | Swims up the nose to the brain; it kills almost everyone it infects. |
| `DISEASE/Brain-eating amoeba/Found` | Found | Warm fresh water worldwide: lakes, hot springs, poorly kept pools. |
| `DISEASE/Brain-eating amoeba/Prevent` | Prevent | Keep your head above warm fresh water or use a nose clip; rinse your nose only with boiled or sterile water. |
| `DISEASE/Brain-eating amoeba/Treat` | Treat | Very few have survived, with a mix of medicines started early. |
| `DISEASE/Brain-eating amoeba/Fact` | Card fact | It does not spread from person to person, and drinking water cannot give it to you. |
| `DISEASE/Brain-eating amoeba/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Brain. |

### Balantidiasis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Balantidiasis/Discovered` | Discovered | The largest single celled parasite of people, described in 1857. |
| `DISEASE/Balantidiasis/Causes` | Causes | Diarrhoea, and sometimes ulcers in the colon. |
| `DISEASE/Balantidiasis/Found` | Found | Where people live close to pigs. |
| `DISEASE/Balantidiasis/Prevent` | Prevent | Drink clean water; keep pig dung away from food and water. |
| `DISEASE/Balantidiasis/Treat` | Treat | An antibiotic, tetracycline, cures it. |
| `DISEASE/Balantidiasis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Gut. |

### Giant intestinal fluke

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Giant intestinal fluke/Discovered` | Discovered | The largest fluke of people, up to 7.5 cm long, first described in 1843. |
| `DISEASE/Giant intestinal fluke/Causes` | Causes | Clings to the gut wall; heavy infections cause pain and swelling. |
| `DISEASE/Giant intestinal fluke/Found` | Found | South and South East Asia, India included; from water plants such as water chestnut. |
| `DISEASE/Giant intestinal fluke/Prevent` | Prevent | Peel or boil water plants before eating them. |
| `DISEASE/Giant intestinal fluke/Treat` | Treat | Praziquantel kills it. |
| `DISEASE/Giant intestinal fluke/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Gut. |

### Rocky Mountain spotted fever

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Rocky Mountain spotted fever/Discovered` | Discovered | Howard Ricketts showed in 1906 that a tick carries it; the Rickettsia bacteria are named after him. |
| `DISEASE/Rocky Mountain spotted fever/Causes` | Causes | High fever, headache and a spotted rash that starts on the wrists and ankles. The bacteria live inside the cells lining the blood vessels, which leak. |
| `DISEASE/Rocky Mountain spotted fever/Found` | Found | The Americas; from dog ticks and wood ticks. |
| `DISEASE/Rocky Mountain spotted fever/Prevent` | Prevent | Check the skin for ticks after being outdoors, and pull one off with tweezers as soon as it is found. |
| `DISEASE/Rocky Mountain spotted fever/Treat` | Treat | The antibiotic doxycycline, started early, even in children. Waiting for a test can cost a life. |
| `DISEASE/Rocky Mountain spotted fever/Fact` | Card fact | Before antibiotics about one in four people who caught it died. |
| `DISEASE/Rocky Mountain spotted fever/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Skin, Brain. |

### Indian tick typhus

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Indian tick typhus/Discovered` | Discovered | A spotted fever caused by Rickettsia conorii, described in Tunisia in 1910. |
| `DISEASE/Indian tick typhus/Causes` | Causes | Fever, a rash and often a small black scab where the tick bit, called an eschar. |
| `DISEASE/Indian tick typhus/Found` | Found | India, around the Mediterranean and in Africa; from dog ticks. |
| `DISEASE/Indian tick typhus/Prevent` | Prevent | Keep ticks off dogs and check for ticks after being in grass or bushes. |
| `DISEASE/Indian tick typhus/Treat` | Treat | The antibiotic doxycycline. |
| `DISEASE/Indian tick typhus/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Skin, Liver. |

### Ehrlichiosis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Ehrlichiosis/Discovered` | Discovered | First found in dogs in 1935, and in people only in 1986. |
| `DISEASE/Ehrlichiosis/Causes` | Causes | Fever, aches and tiredness. The bacteria live inside white blood cells, so blood counts drop. |
| `DISEASE/Ehrlichiosis/Found` | Found | Mostly the United States; from the lone star tick. |
| `DISEASE/Ehrlichiosis/Prevent` | Prevent | Check for ticks after being outdoors and remove them quickly. |
| `DISEASE/Ehrlichiosis/Treat` | Treat | The antibiotic doxycycline. |
| `DISEASE/Ehrlichiosis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Bone Marrow, Liver. |

### Anaplasmosis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Anaplasmosis/Discovered` | Discovered | Found in people in 1994, in Minnesota and Wisconsin. |
| `DISEASE/Anaplasmosis/Causes` | Causes | Fever, chills and aches. The bacteria grow inside neutrophils, the white cells that should fight them. |
| `DISEASE/Anaplasmosis/Found` | Found | North America, Europe and Asia; from the same ticks that carry Lyme disease. |
| `DISEASE/Anaplasmosis/Prevent` | Prevent | Avoid tick bites and remove ticks quickly. |
| `DISEASE/Anaplasmosis/Treat` | Treat | The antibiotic doxycycline. |
| `DISEASE/Anaplasmosis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Bone Marrow, Spleen. |

### Babesiosis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Babesiosis/Discovered` | Discovered | A tiny parasite found by Victor Babeș in cattle's blood in 1888; first seen in a person in 1957. |
| `DISEASE/Babesiosis/Causes` | Causes | It hides inside red blood cells and bursts them, like malaria: fever, tiredness and dark urine. |
| `DISEASE/Babesiosis/Found` | Found | The north-east United States and Europe; from ticks, and rarely from blood transfusions. |
| `DISEASE/Babesiosis/Prevent` | Prevent | Avoid tick bites; blood banks test donors where it is common. |
| `DISEASE/Babesiosis/Treat` | Treat | Two medicines together, usually atovaquone and azithromycin. It is worst for people with no spleen. |
| `DISEASE/Babesiosis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Spleen, Kidneys. |

### Tick-borne encephalitis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Tick-borne encephalitis/Discovered` | Discovered | Described in the far east of Russia in the 1930s. |
| `DISEASE/Tick-borne encephalitis/Causes` | Causes | A flu-like illness, then for some a second fever with swelling of the brain and its coverings. |
| `DISEASE/Tick-borne encephalitis/Found` | Found | Forests from central Europe to Japan; from ticks, and from raw milk of infected goats. |
| `DISEASE/Tick-borne encephalitis/Prevent` | Prevent | A vaccine; avoid tick bites; drink pasteurised milk. |
| `DISEASE/Tick-borne encephalitis/Treat` | Treat | No drug kills the virus; hospital care. |
| `DISEASE/Tick-borne encephalitis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Brain. |

### Tick-borne relapsing fever

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Tick-borne relapsing fever/Discovered` | Discovered | Spiral bacteria, Borrelia, like those of Lyme disease, carried by soft ticks. |
| `DISEASE/Tick-borne relapsing fever/Causes` | Causes | Fever for a few days, then gone, then back again, several times. Each time the bacteria change their coat, so the antibodies made last time miss. |
| `DISEASE/Tick-borne relapsing fever/Found` | Found | Africa, Asia, the Mediterranean and the western Americas; from soft ticks that bite at night, often in old huts and cabins. |
| `DISEASE/Tick-borne relapsing fever/Prevent` | Prevent | Keep huts free of rodents and ticks; sleep off the floor. |
| `DISEASE/Tick-borne relapsing fever/Treat` | Treat | Antibiotics such as doxycycline. |
| `DISEASE/Tick-borne relapsing fever/Fact` | Card fact | Each relapse is a new coat: the same trick the sleeping sickness parasite plays. |
| `DISEASE/Tick-borne relapsing fever/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Brain, Spleen. |

### Tularemia

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Tularemia/Discovered` | Discovered | Named after Tulare County in California, where it was found in ground squirrels in 1911. |
| `DISEASE/Tularemia/Causes` | Causes | An ulcer where the tick bit and swollen lymph nodes nearby; breathed in, a pneumonia. |
| `DISEASE/Tularemia/Found` | Found | The northern half of the world; from ticks and deer flies, and from handling sick rabbits. |
| `DISEASE/Tularemia/Prevent` | Prevent | Avoid tick bites; wear gloves to handle wild rabbits and hares. |
| `DISEASE/Tularemia/Treat` | Treat | Antibiotics such as streptomycin or gentamicin. |
| `DISEASE/Tularemia/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Skin, Lungs. |

### Powassan virus disease

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Powassan virus disease/Discovered` | Discovered | Named after Powassan in Canada, where a boy died of it in 1958. |
| `DISEASE/Powassan virus disease/Causes` | Causes | Fever, then often swelling of the brain. A tick can pass it on within minutes of starting to feed. |
| `DISEASE/Powassan virus disease/Found` | Found | North America and far-eastern Russia; from deer ticks and others. |
| `DISEASE/Powassan virus disease/Prevent` | Prevent | Avoid tick bites. |
| `DISEASE/Powassan virus disease/Treat` | Treat | No drug and no vaccine; hospital care. |
| `DISEASE/Powassan virus disease/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Brain. |

### Eastern equine encephalitis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Eastern equine encephalitis/Discovered` | Discovered | Found in horses in Massachusetts in 1831; the virus was isolated in 1933. |
| `DISEASE/Eastern equine encephalitis/Causes` | Causes | Fever and headache, then sudden swelling of the brain. About a third of people who get the brain illness die. |
| `DISEASE/Eastern equine encephalitis/Found` | Found | The eastern United States, the Caribbean and South America; from mosquitoes that bite birds and then people. |
| `DISEASE/Eastern equine encephalitis/Prevent` | Prevent | Avoid mosquito bites, especially at dusk; horses can be vaccinated. |
| `DISEASE/Eastern equine encephalitis/Treat` | Treat | No drug; hospital care. |
| `DISEASE/Eastern equine encephalitis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Brain. |

### St. Louis encephalitis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/St. Louis encephalitis/Discovered` | Discovered | Named after an outbreak in St. Louis in 1933. |
| `DISEASE/St. Louis encephalitis/Causes` | Causes | Most people have no illness; older people may get fever and swelling of the brain. |
| `DISEASE/St. Louis encephalitis/Found` | Found | The Americas; from mosquitoes that also bite birds. |
| `DISEASE/St. Louis encephalitis/Prevent` | Prevent | Avoid mosquito bites. |
| `DISEASE/St. Louis encephalitis/Treat` | Treat | No drug; hospital care. |
| `DISEASE/St. Louis encephalitis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Brain. |

### La Crosse encephalitis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/La Crosse encephalitis/Discovered` | Discovered | Named after La Crosse in Wisconsin, where a girl died of it in 1960. |
| `DISEASE/La Crosse encephalitis/Causes` | Causes | Fever and headache; in children it can bring seizures. |
| `DISEASE/La Crosse encephalitis/Found` | Found | The eastern United States; from a mosquito that breeds in tree holes and old tyres. |
| `DISEASE/La Crosse encephalitis/Prevent` | Prevent | Empty water from old tyres and containers; avoid mosquito bites. |
| `DISEASE/La Crosse encephalitis/Treat` | Treat | No drug; hospital care. Most children recover. |
| `DISEASE/La Crosse encephalitis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Brain. |

### Ross River fever

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Ross River fever/Discovered` | Discovered | Named after the Ross River in Queensland, where the virus was found in mosquitoes in 1959. |
| `DISEASE/Ross River fever/Causes` | Causes | Painful, swollen joints, a rash and tiredness that can last for months. |
| `DISEASE/Ross River fever/Found` | Found | Australia and the Pacific islands; from mosquitoes. |
| `DISEASE/Ross River fever/Prevent` | Prevent | Avoid mosquito bites. |
| `DISEASE/Ross River fever/Treat` | Treat | Rest and pain relief; no drug kills the virus. |
| `DISEASE/Ross River fever/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Bones and joints. |

### Mayaro fever

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Mayaro fever/Discovered` | Discovered | A cousin of the chikungunya virus, found in Trinidad in 1954. |
| `DISEASE/Mayaro fever/Causes` | Causes | Fever and painful joints, like chikungunya, that can last for months. |
| `DISEASE/Mayaro fever/Found` | Found | The Amazon and the Caribbean; from forest mosquitoes. |
| `DISEASE/Mayaro fever/Prevent` | Prevent | Avoid mosquito bites. |
| `DISEASE/Mayaro fever/Treat` | Treat | Rest and pain relief; no drug kills the virus. |
| `DISEASE/Mayaro fever/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Bones and joints. |

### Cutaneous leishmaniasis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Cutaneous leishmaniasis/Discovered` | Discovered | The same family of parasite as kala-azar, found in 1903; old names include the Delhi boil and the Baghdad boil. |
| `DISEASE/Cutaneous leishmaniasis/Causes` | Causes | A sore where the sandfly bit, which grows into an open ulcer and heals over months, leaving a scar. The parasite lives inside macrophages. |
| `DISEASE/Cutaneous leishmaniasis/Found` | Found | South Asia, the Middle East, Africa and Latin America; from sandflies. |
| `DISEASE/Cutaneous leishmaniasis/Prevent` | Prevent | Bed nets and insect repellent; sandflies bite at night. |
| `DISEASE/Cutaneous leishmaniasis/Treat` | Treat | Many sores heal by themselves; others are treated with medicines injected into the sore or given by mouth. |
| `DISEASE/Cutaneous leishmaniasis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Skin. |

### Sandfly fever

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Sandfly fever/Discovered` | Discovered | Known to soldiers around the Mediterranean as the three-day fever; the viruses were found in the 1940s. |
| `DISEASE/Sandfly fever/Causes` | Causes | A sudden fever for about three days; one kind, the Toscana virus, can swell the coverings of the brain. |
| `DISEASE/Sandfly fever/Found` | Found | Around the Mediterranean, the Middle East and South Asia; from sandflies. |
| `DISEASE/Sandfly fever/Prevent` | Prevent | Bed nets and insect repellent. |
| `DISEASE/Sandfly fever/Treat` | Treat | Rest; it goes by itself. |
| `DISEASE/Sandfly fever/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Brain. |

### Murine typhus

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Murine typhus/Discovered` | Discovered | A Rickettsia carried by rat fleas, told apart from epidemic typhus in the 1920s. |
| `DISEASE/Murine typhus/Causes` | Causes | Fever, headache and a rash, milder than epidemic typhus. |
| `DISEASE/Murine typhus/Found` | Found | Warm ports and cities worldwide, India among them; from the droppings of fleas on rats. |
| `DISEASE/Murine typhus/Prevent` | Prevent | Control rats and their fleas. |
| `DISEASE/Murine typhus/Treat` | Treat | The antibiotic doxycycline. |
| `DISEASE/Murine typhus/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Brain, Liver. |

### Trench fever

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Trench fever/Discovered` | Discovered | Hundreds of thousands of soldiers in the trenches of the First World War caught it from body lice. |
| `DISEASE/Trench fever/Causes` | Causes | A fever that comes back every five days, and pain in the shins. Years later it can infect the heart's valves. |
| `DISEASE/Trench fever/Found` | Found | Today among people who are homeless, where body lice spread; from the lice's droppings rubbed into a bite. |
| `DISEASE/Trench fever/Prevent` | Prevent | Clean clothes and washing, which get rid of body lice. |
| `DISEASE/Trench fever/Treat` | Treat | Antibiotics such as doxycycline. |
| `DISEASE/Trench fever/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Bones and joints, Heart. |

### Loiasis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Loiasis/Discovered` | Discovered | Called the African eye worm: an adult worm can be seen crawling across the white of the eye. |
| `DISEASE/Loiasis/Causes` | Causes | Itchy swellings that come and go under the skin as the worm moves, and sometimes the worm in the eye. |
| `DISEASE/Loiasis/Found` | Found | The rainforests of West and Central Africa; from deer flies that bite in the day. |
| `DISEASE/Loiasis/Prevent` | Prevent | Long sleeves and repellent; a weekly medicine for those who stay long. |
| `DISEASE/Loiasis/Treat` | Treat | Medicines that kill the worms, given with care; a worm in the eye can be taken out. |
| `DISEASE/Loiasis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Eyes, Skin. |

### Oropouche fever

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Oropouche fever/Discovered` | Discovered | Found in Trinidad in 1955 and named after the Oropouche River. |
| `DISEASE/Oropouche fever/Causes` | Causes | Fever, headache and aches; it often comes back a week or two later, and rarely swells the coverings of the brain. It has been linked to harm to unborn babies. |
| `DISEASE/Oropouche fever/Found` | Found | The Amazon, Central America and the Caribbean; from tiny biting midges. |
| `DISEASE/Oropouche fever/Prevent` | Prevent | Repellent and fine nets; midges pass through ordinary mosquito nets. |
| `DISEASE/Oropouche fever/Treat` | Treat | Rest; no drug kills the virus. |
| `DISEASE/Oropouche fever/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Brain. |

### Croup

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Croup/Discovered` | Discovered | The parainfluenza viruses behind most croup were found in the late 1950s. |
| `DISEASE/Croup/Causes` | Causes | A barking cough and a harsh sound when breathing in, as the windpipe below the voice box swells. Mostly in children under five. |
| `DISEASE/Croup/Found` | Found | Everywhere; spread by coughs and sneezes, most in autumn and winter. |
| `DISEASE/Croup/Prevent` | Prevent | Wash hands and keep sick children home. There is no vaccine. |
| `DISEASE/Croup/Treat` | Treat | A dose of steroid medicine brings the swelling down; most children are better in a few days. |
| `DISEASE/Croup/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Lungs. |

### Bird flu (H5N1)

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Bird flu (H5N1)/Discovered` | Discovered | Found in geese in China in 1996; it first killed people in Hong Kong in 1997. |
| `DISEASE/Bird flu (H5N1)/Causes` | Causes | A severe pneumonia. So far it rarely passes from one person to another. |
| `DISEASE/Bird flu (H5N1)/Found` | Found | Wherever infected wild birds and poultry are; caught by close contact with sick birds. |
| `DISEASE/Bird flu (H5N1)/Prevent` | Prevent | Keep away from sick or dead birds, and cook poultry and eggs well. |
| `DISEASE/Bird flu (H5N1)/Treat` | Treat | Antiviral medicines such as oseltamivir, given early, and hospital care. |
| `DISEASE/Bird flu (H5N1)/Fact` | Card fact | Since 2024 it has spread among dairy cows in the United States, which scientists are watching closely. |
| `DISEASE/Bird flu (H5N1)/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Lungs. |

### SARS

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/SARS/Discovered` | Discovered | Appeared in southern China in 2002; Carlo Urbani, the doctor who raised the alarm, died of it. |
| `DISEASE/SARS/Causes` | Causes | Fever, then a pneumonia that put many in hospital; about one in ten people who caught it died. |
| `DISEASE/SARS/Found` | Found | It reached about 30 countries in 2003 and was stopped that year; there has been none since 2004. |
| `DISEASE/SARS/Prevent` | Prevent | It was stopped by finding cases, isolating them and tracing the people they had met. There is no vaccine. |
| `DISEASE/SARS/Treat` | Treat | Hospital care; no drug was shown to kill the virus. |
| `DISEASE/SARS/Fact` | Card fact | It is a cousin of the virus that causes COVID-19. |
| `DISEASE/SARS/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Lungs. |

### Hantavirus pulmonary syndrome

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Hantavirus pulmonary syndrome/Discovered` | Discovered | Found in 1993 in the Four Corners region of the United States, after young, healthy people died suddenly. |
| `DISEASE/Hantavirus pulmonary syndrome/Causes` | Causes | Fever and aches, then the lungs fill with fluid and the heart weakens. More than a third of people who get it die. |
| `DISEASE/Hantavirus pulmonary syndrome/Found` | Found | The Americas; from breathing in dust from the droppings of wild mice and rats. One kind, Andes virus, can also pass between people in close contact. |
| `DISEASE/Hantavirus pulmonary syndrome/Prevent` | Prevent | Keep rodents out of homes; wet droppings with disinfectant before cleaning, and never sweep them dry. |
| `DISEASE/Hantavirus pulmonary syndrome/Treat` | Treat | Intensive care; no drug kills the virus. |
| `DISEASE/Hantavirus pulmonary syndrome/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Lungs, Heart. |

### Psittacosis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Psittacosis/Discovered` | Discovered | Also called parrot fever; in 1929 and 1930 imported parrots spread it to several countries. |
| `DISEASE/Psittacosis/Causes` | Causes | Fever, headache and a dry cough, sometimes a pneumonia. The bacteria live inside cells. |
| `DISEASE/Psittacosis/Found` | Found | Worldwide; from breathing in dust from the droppings of infected parrots, pigeons and poultry. |
| `DISEASE/Psittacosis/Prevent` | Prevent | Keep bird cages clean, and buy birds that a vet has checked. |
| `DISEASE/Psittacosis/Treat` | Treat | The antibiotic doxycycline. |
| `DISEASE/Psittacosis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Lungs. |

### Hib disease

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Hib disease/Discovered` | Discovered | Named Haemophilus influenzae because in 1892 it was wrongly thought to cause the flu. |
| `DISEASE/Hib disease/Causes` | Causes | Meningitis, pneumonia, and a swollen epiglottis that can block a young child's airway. |
| `DISEASE/Hib disease/Found` | Found | Everywhere; spread by coughs and sneezes, mostly to children under five. |
| `DISEASE/Hib disease/Prevent` | Prevent | The Hib vaccine for babies, which has made it rare where it is used. In India it is part of the pentavalent vaccine. |
| `DISEASE/Hib disease/Treat` | Treat | Antibiotics, in hospital. |
| `DISEASE/Hib disease/Fact` | Card fact | Its name is a mistake that stuck: the flu is caused by a virus, found in 1933. |
| `DISEASE/Hib disease/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Brain, Lungs. |

### Valley fever

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Valley fever/Discovered` | Discovered | Coccidioides, a fungus of desert soil, named after the San Joaquin Valley in California, where it was common. |
| `DISEASE/Valley fever/Causes` | Causes | Most people have a cough like the flu; a few get a long lung illness, or it spreads to the skin, bones or brain. |
| `DISEASE/Valley fever/Found` | Found | Dry soils of the south-western United States, Mexico and parts of Central and South America; from breathing in dust. |
| `DISEASE/Valley fever/Prevent` | Prevent | Stay indoors in dust storms, and wet the soil before digging. |
| `DISEASE/Valley fever/Treat` | Treat | Most get better alone; antifungal medicines such as fluconazole for the rest. |
| `DISEASE/Valley fever/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Lungs. |

### Blastomycosis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Blastomycosis/Discovered` | Discovered | A fungus of damp soil and rotting wood, described by Thomas Gilchrist in 1894. |
| `DISEASE/Blastomycosis/Causes` | Causes | A cough and fever like pneumonia; it can spread to the skin, where it makes crusted sores. |
| `DISEASE/Blastomycosis/Found` | Found | Near the Great Lakes and the Mississippi and Ohio rivers of North America; from breathing in spores from soil. |
| `DISEASE/Blastomycosis/Prevent` | Prevent | No simple way to avoid it where it lives; know the signs. |
| `DISEASE/Blastomycosis/Treat` | Treat | Antifungal medicines such as itraconazole. |
| `DISEASE/Blastomycosis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Lungs, Skin. |

### Enterovirus D68

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Enterovirus D68/Discovered` | Discovered | First found in California in 1962; a large outbreak in 2014 put many children in hospital. |
| `DISEASE/Enterovirus D68/Causes` | Causes | A cold that can turn into wheezing and trouble breathing, worst in children with asthma. Rarely, a sudden weakness of an arm or a leg. |
| `DISEASE/Enterovirus D68/Found` | Found | Everywhere; spread by coughs and sneezes, mostly in late summer and autumn. |
| `DISEASE/Enterovirus D68/Prevent` | Prevent | Wash hands, cover coughs, and keep sick children home. |
| `DISEASE/Enterovirus D68/Treat` | Treat | Care for the breathing; no drug kills the virus. |
| `DISEASE/Enterovirus D68/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Lungs, Brain. |

### Scarlet fever

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Scarlet fever/Discovered` | Discovered | Caused by the same Streptococcus bacteria as strep throat, making a toxin that gives the rash. |
| `DISEASE/Scarlet fever/Causes` | Causes | A sore throat, fever, a red rash that feels like sandpaper, and a bright red tongue. |
| `DISEASE/Scarlet fever/Found` | Found | Everywhere, mostly in children aged 5 to 15; spread by coughs, sneezes and shared cups. |
| `DISEASE/Scarlet fever/Prevent` | Prevent | Wash hands and do not share cups; children stay home until a day after antibiotics start. |
| `DISEASE/Scarlet fever/Treat` | Treat | Antibiotics such as penicillin, which also prevent rheumatic fever, which can harm the heart. |
| `DISEASE/Scarlet fever/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Skin, Heart. |

### Glanders

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Glanders/Discovered` | Discovered | A disease of horses known since ancient Greece; the bacteria were found in 1882. |
| `DISEASE/Glanders/Causes` | Causes | Fever and pneumonia, or sores where it got in through the skin; without treatment it is often deadly. |
| `DISEASE/Glanders/Found` | Found | Gone from most of the world; still in horses, mules and donkeys in parts of Asia, the Middle East, Africa and South America. |
| `DISEASE/Glanders/Prevent` | Prevent | Testing horses and putting down sick ones; there is no vaccine. |
| `DISEASE/Glanders/Treat` | Treat | Long courses of antibiotics. |
| `DISEASE/Glanders/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Lungs, Skin. |

### Lymphocytic choriomeningitis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Lymphocytic choriomeningitis/Discovered` | Discovered | One of the first viruses found to cause meningitis, in 1933. |
| `DISEASE/Lymphocytic choriomeningitis/Causes` | Causes | An illness like the flu, then for some a swelling of the coverings of the brain. In pregnancy it can harm the baby. |
| `DISEASE/Lymphocytic choriomeningitis/Found` | Found | Worldwide; from house mice, by breathing in dust from their droppings or urine. |
| `DISEASE/Lymphocytic choriomeningitis/Prevent` | Prevent | Keep mice out of the home, and clean droppings wet, never by sweeping. |
| `DISEASE/Lymphocytic choriomeningitis/Treat` | Treat | Hospital care; most people recover. |
| `DISEASE/Lymphocytic choriomeningitis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Brain. |

### Roseola

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Roseola/Discovered` | Discovered | Caused by human herpesvirus 6, found in 1986; most children have had it by the age of two. |
| `DISEASE/Roseola/Causes` | Causes | Three days of high fever, then a pink rash as the fever goes. The fever can bring a seizure. |
| `DISEASE/Roseola/Found` | Found | Everywhere; from the saliva of people who carry the virus without being ill. |
| `DISEASE/Roseola/Prevent` | Prevent | Wash hands; nearly every child catches it, and it is usually mild. |
| `DISEASE/Roseola/Treat` | Treat | Rest, drinks and medicine for the fever. |
| `DISEASE/Roseola/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Skin, Brain. |

### Hendra virus

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Hendra virus/Discovered` | Discovered | Found in 1994 in Hendra, a suburb of Brisbane, after horses and their trainer died. |
| `DISEASE/Hendra virus/Causes` | Causes | Fever and a cough, then pneumonia or swelling of the brain. More than half the people who have caught it died. |
| `DISEASE/Hendra virus/Found` | Found | Australia; fruit bats pass it to horses, and sick horses to people. |
| `DISEASE/Hendra virus/Prevent` | Prevent | A vaccine for horses, and protective clothing when caring for a sick horse. |
| `DISEASE/Hendra virus/Treat` | Treat | Hospital care; no drug kills the virus. |
| `DISEASE/Hendra virus/Fact` | Card fact | It is a close cousin of the Nipah virus. |
| `DISEASE/Hendra virus/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Lungs, Brain. |

### Paracoccidioidomycosis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Paracoccidioidomycosis/Discovered` | Discovered | Described by Adolfo Lutz in Brazil in 1908. |
| `DISEASE/Paracoccidioidomycosis/Causes` | Causes | Slow damage to the lungs, and sores in the mouth and on the skin, often years after the fungus was breathed in. |
| `DISEASE/Paracoccidioidomycosis/Found` | Found | Latin America, most in Brazil; caught by farm workers from breathing in soil dust. |
| `DISEASE/Paracoccidioidomycosis/Prevent` | Prevent | No simple prevention; not smoking lowers the risk of the lung disease. |
| `DISEASE/Paracoccidioidomycosis/Treat` | Treat | Antifungal medicines such as itraconazole, for months. |
| `DISEASE/Paracoccidioidomycosis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Lungs, Skin. |

### Pontiac fever

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Pontiac fever/Discovered` | Discovered | Named after Pontiac in Michigan, where in 1968 it made 144 people at a health department ill. |
| `DISEASE/Pontiac fever/Causes` | Causes | Fever, aches and headache for a few days, with no pneumonia. It is the mild illness of the Legionnaires' bacteria. |
| `DISEASE/Pontiac fever/Found` | Found | Worldwide; from breathing in fine water droplets from hot tubs, cooling towers and showers. |
| `DISEASE/Pontiac fever/Prevent` | Prevent | Clean and look after water systems. |
| `DISEASE/Pontiac fever/Treat` | Treat | It goes by itself in a few days. |
| `DISEASE/Pontiac fever/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Lungs. |

### Adenovirus pneumonia

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Adenovirus pneumonia/Discovered` | Discovered | Adenoviruses were found in 1953 in tissue from children's adenoids, which gave them their name. |
| `DISEASE/Adenovirus pneumonia/Causes` | Causes | Sore throat, fever and a cough, sometimes red eyes, and in some children a pneumonia. |
| `DISEASE/Adenovirus pneumonia/Found` | Found | Everywhere; spread by coughs, by touch, and in swimming pools that are not kept clean. |
| `DISEASE/Adenovirus pneumonia/Prevent` | Prevent | Wash hands and keep pools properly cleaned. The United States army vaccinates its recruits. |
| `DISEASE/Adenovirus pneumonia/Treat` | Treat | Most get better alone; care for the breathing. |
| `DISEASE/Adenovirus pneumonia/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Lungs, Eyes. |

### Parechovirus infection

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Parechovirus infection/Discovered` | Discovered | Parechoviruses were first found in 1956, and counted as echoviruses until 1999. |
| `DISEASE/Parechovirus infection/Causes` | Causes | In babies under three months, fever, fussiness and sometimes swelling of the brain; older children have a cold or no illness. |
| `DISEASE/Parechovirus infection/Found` | Found | Everywhere; spread by coughs and from stools, most in summer. |
| `DISEASE/Parechovirus infection/Prevent` | Prevent | Wash hands, especially around newborn babies. |
| `DISEASE/Parechovirus infection/Treat` | Treat | Hospital care; no drug kills the virus. |
| `DISEASE/Parechovirus infection/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Brain. |

### Meningococcal septicaemia

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Meningococcal septicaemia/Discovered` | Discovered | The same bacterium as meningococcal meningitis, Neisseria meningitidis, found in 1887. |
| `DISEASE/Meningococcal septicaemia/Causes` | Causes | The bacteria multiply in the blood: fever, then a rash of dark spots that do not fade when pressed, and shock within hours. |
| `DISEASE/Meningococcal septicaemia/Found` | Found | Everywhere, most in the meningitis belt of Africa; spread by close contact with the saliva of people who carry it. |
| `DISEASE/Meningococcal septicaemia/Prevent` | Prevent | Meningococcal vaccines, and antibiotics for people who were close to a case. |
| `DISEASE/Meningococcal septicaemia/Treat` | Treat | Antibiotics and intensive care at once; every hour counts. |
| `DISEASE/Meningococcal septicaemia/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Heart, Kidneys, Skin. |

### C. pneumoniae infection

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/C. pneumoniae infection/Discovered` | Discovered | First taken from a child's eye in Taiwan in 1965, and named as its own kind of bacterium in 1989. |
| `DISEASE/C. pneumoniae infection/Causes` | Causes | A sore throat, a long dry cough and sometimes a mild pneumonia. It lives inside cells, so many antibiotics miss it. |
| `DISEASE/C. pneumoniae infection/Found` | Found | Everywhere; spread by coughs. Most adults have had it at some time. |
| `DISEASE/C. pneumoniae infection/Prevent` | Prevent | Wash hands and cover coughs. |
| `DISEASE/C. pneumoniae infection/Treat` | Treat | Antibiotics that work inside cells, such as azithromycin or doxycycline. |
| `DISEASE/C. pneumoniae infection/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Lungs. |

### Mpox

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Mpox/Discovered` | Discovered | First seen in laboratory monkeys in Denmark in 1958; the first human case was a child in the Democratic Republic of the Congo in 1970. |
| `DISEASE/Mpox/Causes` | Causes | Fever and swollen lymph nodes, then a rash that turns into firm blisters and scabs. |
| `DISEASE/Mpox/Found` | Found | Central and West Africa, and since 2022 many other countries; caught by close skin contact and from infected animals. |
| `DISEASE/Mpox/Prevent` | Prevent | A vaccine first made against smallpox, given to people at high risk. |
| `DISEASE/Mpox/Treat` | Treat | Most people get better in two to four weeks, with care for the pain and the sores. The antiviral tecovirimat did not speed healing in two large trials. |
| `DISEASE/Mpox/Fact` | Card fact | The WHO renamed it from monkeypox in 2022. Its main animal hosts are thought to be rodents, not monkeys. |
| `DISEASE/Mpox/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Skin. |

### Sporotrichosis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Sporotrichosis/Discovered` | Discovered | Described by Benjamin Schenck in Baltimore in 1898. |
| `DISEASE/Sporotrichosis/Causes` | Causes | A painless bump where a thorn or splinter went in, then a line of sores up the arm. |
| `DISEASE/Sporotrichosis/Found` | Found | Worldwide in soil and plants, so it is called rose gardener's disease. In Brazil infected cats spread it by scratches. |
| `DISEASE/Sporotrichosis/Prevent` | Prevent | Wear gloves when gardening with roses, moss or hay. |
| `DISEASE/Sporotrichosis/Treat` | Treat | The antifungal itraconazole, for months. |
| `DISEASE/Sporotrichosis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Skin. |

### Chromoblastomycosis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Chromoblastomycosis/Discovered` | Discovered | Seen in Brazil by Alexandre Pedroso in 1911, and first published by Max Rudolph in 1914. |
| `DISEASE/Chromoblastomycosis/Causes` | Causes | Slow, warty, crusted growths on the feet or legs that spread over years. |
| `DISEASE/Chromoblastomycosis/Found` | Found | Tropical countries, India included; fungi in soil and wood enter through small cuts, mostly in barefoot farm workers. |
| `DISEASE/Chromoblastomycosis/Prevent` | Prevent | Wear shoes and protect the skin when working outdoors. |
| `DISEASE/Chromoblastomycosis/Treat` | Treat | Antifungals such as itraconazole for a long time; small patches are cut out or frozen. |
| `DISEASE/Chromoblastomycosis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Skin. |

### Yaws

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Yaws/Discovered` | Discovered | Caused by a close cousin of the bacterium of syphilis, Treponema pallidum pertenue. |
| `DISEASE/Yaws/Causes` | Causes | Sores on the skin and later damage to bones, mostly in children. |
| `DISEASE/Yaws/Found` | Found | Warm, humid places in Africa, Asia and the Pacific; spread when skin touches an open sore. |
| `DISEASE/Yaws/Prevent` | Prevent | Treating whole communities with one dose of an antibiotic, and washing with soap and water. |
| `DISEASE/Yaws/Treat` | Treat | A single dose of the antibiotic azithromycin. |
| `DISEASE/Yaws/Fact` | Card fact | In 2016 India became the first country the WHO declared free of yaws. |
| `DISEASE/Yaws/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Skin, Bones and joints. |

### Buruli ulcer

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Buruli ulcer/Discovered` | Discovered | First described in Australia in 1948, and named after Buruli in Uganda, where many cases were seen in the 1960s. |
| `DISEASE/Buruli ulcer/Causes` | Causes | A painless lump that becomes a large, deep ulcer, because the bacteria release a toxin that kills skin. |
| `DISEASE/Buruli ulcer/Found` | Found | West and Central Africa and Australia, near wetlands; how it is caught is not fully known. |
| `DISEASE/Buruli ulcer/Prevent` | Prevent | There is no vaccine; finding and treating it early stops the damage. |
| `DISEASE/Buruli ulcer/Treat` | Treat | Eight weeks of antibiotics such as rifampicin and clarithromycin. |
| `DISEASE/Buruli ulcer/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Skin. |

### Erysipelas

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Erysipelas/Discovered` | Discovered | Known since ancient times; Hippocrates wrote about it. |
| `DISEASE/Erysipelas/Causes` | Causes | A bright red, raised, hot patch of skin with a sharp edge, often on a leg or the face, with fever. |
| `DISEASE/Erysipelas/Found` | Found | Everywhere; streptococcus bacteria enter through small breaks in the skin. |
| `DISEASE/Erysipelas/Prevent` | Prevent | Look after cuts and cracked skin, and treat athlete's foot. |
| `DISEASE/Erysipelas/Treat` | Treat | Antibiotics such as penicillin. |
| `DISEASE/Erysipelas/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Skin. |

### Necrotising fasciitis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Necrotising fasciitis/Discovered` | Discovered | Described in soldiers in the American Civil War, and given its name in 1952. |
| `DISEASE/Necrotising fasciitis/Causes` | Causes | Pain far worse than the wound looks, then tissue under the skin dies fast, and shock follows. |
| `DISEASE/Necrotising fasciitis/Found` | Found | Everywhere but rare; streptococcus and other bacteria enter through a wound. |
| `DISEASE/Necrotising fasciitis/Prevent` | Prevent | Clean and cover wounds, and see a doctor quickly for pain that keeps getting worse. |
| `DISEASE/Necrotising fasciitis/Treat` | Treat | Emergency surgery to remove dead tissue, with antibiotics; every hour counts. |
| `DISEASE/Necrotising fasciitis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Skin, Heart. |

### Staphylococcal scalded skin syndrome

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Staphylococcal scalded skin syndrome/Discovered` | Discovered | Described in babies by the doctor Gottfried Ritter von Rittershain in Prague in 1878. |
| `DISEASE/Staphylococcal scalded skin syndrome/Causes` | Causes | Fever, then the skin turns red and its top layer peels off in sheets, as if scalded, because of a bacterial toxin. |
| `DISEASE/Staphylococcal scalded skin syndrome/Found` | Found | Everywhere, mostly in babies and young children; caused by Staphylococcus aureus. |
| `DISEASE/Staphylococcal scalded skin syndrome/Prevent` | Prevent | Hand washing in nurseries, and treating skin infections early. |
| `DISEASE/Staphylococcal scalded skin syndrome/Treat` | Treat | Antibiotics in hospital and care like that for a burn; the skin heals without scars. |
| `DISEASE/Staphylococcal scalded skin syndrome/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Skin. |

### Orf

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Orf/Discovered` | Discovered | A disease of sheep and goats known for centuries; its virus is a poxvirus. |
| `DISEASE/Orf/Causes` | Causes | A firm, sometimes painful lump on a finger or hand that heals by itself. |
| `DISEASE/Orf/Found` | Found | Wherever sheep and goats are kept; caught by touching the sores on their mouths. |
| `DISEASE/Orf/Prevent` | Prevent | Wear gloves when handling lambs, kids and the mouths of sheep and goats. |
| `DISEASE/Orf/Treat` | Treat | It heals by itself in about six weeks. |
| `DISEASE/Orf/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Skin. |

### Common warts

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Common warts/Discovered` | Discovered | Caused by human papillomaviruses; in 1907 Giuseppe Ciuffo showed warts were passed on by something smaller than bacteria. |
| `DISEASE/Common warts/Causes` | Causes | Small, rough, harmless bumps on the skin, often on hands and feet. |
| `DISEASE/Common warts/Found` | Found | Everywhere; caught by touch, and from wet floors around pools. |
| `DISEASE/Common warts/Prevent` | Prevent | Do not share towels, and wear sandals in shared showers. |
| `DISEASE/Common warts/Treat` | Treat | Many go away by themselves; others are frozen or treated with salicylic acid. |
| `DISEASE/Common warts/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Skin. |

### Herpetic whitlow

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Herpetic whitlow/Discovered` | Discovered | Caused by the herpes simplex virus, the same virus as cold sores. |
| `DISEASE/Herpetic whitlow/Causes` | Causes | A painful, swollen fingertip with small blisters. |
| `DISEASE/Herpetic whitlow/Found` | Found | Everywhere; caught when a finger touches a cold sore, so it is seen in children who suck their fingers and in health workers. |
| `DISEASE/Herpetic whitlow/Prevent` | Prevent | Do not touch cold sores, and wear gloves when caring for patients. |
| `DISEASE/Herpetic whitlow/Treat` | Treat | It heals by itself in two to three weeks; antivirals such as aciclovir help if given early. It must not be cut open. |
| `DISEASE/Herpetic whitlow/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Skin. |

### Cat-scratch disease

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Cat-scratch disease/Discovered` | Discovered | Its bacterium, Bartonella henselae, was identified in the early 1990s. |
| `DISEASE/Cat-scratch disease/Causes` | Causes | A small bump where a cat scratched, then swollen, tender lymph nodes and fever. |
| `DISEASE/Cat-scratch disease/Found` | Found | Everywhere; kittens carry the bacteria, and fleas spread them between cats. |
| `DISEASE/Cat-scratch disease/Prevent` | Prevent | Wash scratches and bites, keep cats free of fleas, and do not let cats lick open wounds. |
| `DISEASE/Cat-scratch disease/Treat` | Treat | Most people get better by themselves; antibiotics such as azithromycin help. |
| `DISEASE/Cat-scratch disease/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Skin. |

### Rat-bite fever

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Rat-bite fever/Discovered` | Discovered | Two bacteria cause it: Streptobacillus moniliformis, and Spirillum minus, whose form is called sodoku in Japan. |
| `DISEASE/Rat-bite fever/Causes` | Causes | Fever, a rash and painful, swollen joints, a few days after a rat bite or scratch. |
| `DISEASE/Rat-bite fever/Found` | Found | Everywhere rats live; also from food or water soiled by rats. |
| `DISEASE/Rat-bite fever/Prevent` | Prevent | Keep rats away, wear gloves when handling pet rats, and wash any bite. |
| `DISEASE/Rat-bite fever/Treat` | Treat | Antibiotics such as penicillin. |
| `DISEASE/Rat-bite fever/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Skin, Bones and joints. |

### Erysipeloid

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Erysipeloid/Discovered` | Discovered | Its bacterium, Erysipelothrix, was found by Robert Koch in 1876; it also causes a disease of pigs. |
| `DISEASE/Erysipeloid/Causes` | Causes | A painful, purple-red swelling on a finger or hand that spreads slowly. |
| `DISEASE/Erysipeloid/Found` | Found | Worldwide; in people who handle fish, meat or poultry, through small cuts. |
| `DISEASE/Erysipeloid/Prevent` | Prevent | Wear gloves when handling raw fish and meat. |
| `DISEASE/Erysipeloid/Treat` | Treat | The antibiotic penicillin. |
| `DISEASE/Erysipeloid/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Skin. |

### Fish tank granuloma

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Fish tank granuloma/Discovered` | Discovered | Caused by Mycobacterium marinum, first found in dead fish at an aquarium in Philadelphia in 1926. |
| `DISEASE/Fish tank granuloma/Causes` | Causes | A slow bump or sore on a hand or finger, sometimes with more bumps up the arm. |
| `DISEASE/Fish tank granuloma/Found` | Found | Worldwide; from fish tanks, pools and fish, through cuts. It is a cousin of the tuberculosis bacterium. |
| `DISEASE/Fish tank granuloma/Prevent` | Prevent | Wear gloves when cleaning a fish tank. |
| `DISEASE/Fish tank granuloma/Treat` | Treat | Months of antibiotics such as clarithromycin. |
| `DISEASE/Fish tank granuloma/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Skin. |

### Cutaneous larva migrans

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Cutaneous larva migrans/Discovered` | Discovered | Described in 1874 and called creeping eruption; the larvae of dog and cat hookworms cause it. |
| `DISEASE/Cutaneous larva migrans/Causes` | Causes | An itchy, wavy red line that moves a little each day, as a larva wanders under the skin. |
| `DISEASE/Cutaneous larva migrans/Found` | Found | Warm sandy beaches and soil where dogs and cats have left their droppings; the larvae enter bare skin. |
| `DISEASE/Cutaneous larva migrans/Prevent` | Prevent | Wear shoes on beaches, sit on a towel, and deworm pets. |
| `DISEASE/Cutaneous larva migrans/Treat` | Treat | Antiworm medicines such as albendazole or ivermectin. |
| `DISEASE/Cutaneous larva migrans/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Skin. |

### Hot tub folliculitis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Hot tub folliculitis/Discovered` | Discovered | Linked to the bacterium Pseudomonas aeruginosa in hot tubs in the 1970s. |
| `DISEASE/Hot tub folliculitis/Causes` | Causes | Itchy red bumps around hairs, mostly where a swimsuit sat, a day or two after a hot tub. |
| `DISEASE/Hot tub folliculitis/Found` | Found | Everywhere; from hot tubs and pools with too little chlorine. |
| `DISEASE/Hot tub folliculitis/Prevent` | Prevent | Keep hot tubs clean and properly chlorinated, and shower after using one. |
| `DISEASE/Hot tub folliculitis/Treat` | Treat | It goes away by itself in a week or two. |
| `DISEASE/Hot tub folliculitis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Skin. |

### Vibrio wound infection

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Vibrio wound infection/Discovered` | Discovered | Its bacterium, Vibrio vulnificus, was named in 1979. |
| `DISEASE/Vibrio wound infection/Causes` | Causes | A wound swells, blisters and darkens fast; the bacteria can enter the blood and cause shock. |
| `DISEASE/Vibrio wound infection/Found` | Found | Warm coastal seawater; through cuts, most dangerous for people with liver disease. |
| `DISEASE/Vibrio wound infection/Prevent` | Prevent | Keep cuts out of warm seawater, and cover them. |
| `DISEASE/Vibrio wound infection/Treat` | Treat | Antibiotics such as doxycycline, and surgery; it can kill within days. |
| `DISEASE/Vibrio wound infection/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Skin, Heart. |

### Toxic shock syndrome

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Toxic shock syndrome/Discovered` | Discovered | Named in 1978; an outbreak around 1980 was linked to very absorbent tampons. |
| `DISEASE/Toxic shock syndrome/Causes` | Causes | Sudden high fever, a rash like sunburn and a dangerous fall in blood pressure, caused by a bacterial toxin. |
| `DISEASE/Toxic shock syndrome/Found` | Found | Everywhere but rare; from Staphylococcus aureus or streptococcus, after a wound, surgery, or a tampon left in too long. |
| `DISEASE/Toxic shock syndrome/Prevent` | Prevent | Change tampons often, and keep wounds clean. |
| `DISEASE/Toxic shock syndrome/Treat` | Treat | Hospital care, antibiotics, and removing the source of the infection. |
| `DISEASE/Toxic shock syndrome/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Heart, Kidneys, Skin. |

### Pasteurella bite infection

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Pasteurella bite infection/Discovered` | Discovered | Pasteurella is named after Louis Pasteur, who studied chicken cholera, which one kind causes. |
| `DISEASE/Pasteurella bite infection/Causes` | Causes | Within a day of a dog or cat bite, red, painful swelling; it can spread to joints and bone. |
| `DISEASE/Pasteurella bite infection/Found` | Found | Everywhere; it lives in the mouths of most cats and many dogs. |
| `DISEASE/Pasteurella bite infection/Prevent` | Prevent | Wash any bite at once with soap and water and see a doctor, above all for a cat bite. |
| `DISEASE/Pasteurella bite infection/Treat` | Treat | Antibiotics such as amoxicillin with clavulanate. |
| `DISEASE/Pasteurella bite infection/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Skin, Bones and joints. |

### Lassa fever

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Lassa fever/Discovered` | Discovered | First found in 1969 in the town of Lassa in Nigeria, after two missionary nurses died. |
| `DISEASE/Lassa fever/Causes` | Causes | Most people have a mild fever; some bleed, swell and go into shock. |
| `DISEASE/Lassa fever/Found` | Found | West Africa; from food and homes soiled by the urine of multimammate rats, and from sick people's body fluids. |
| `DISEASE/Lassa fever/Prevent` | Prevent | Store food in containers rats cannot get into, and keep homes clean. |
| `DISEASE/Lassa fever/Treat` | Treat | The antiviral ribavirin, given early, and hospital care. |
| `DISEASE/Lassa fever/Fact` | Card fact | About a third of the people who survive it lose some of their hearing. |
| `DISEASE/Lassa fever/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Liver, Kidneys. |

### Marburg virus disease

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Marburg virus disease/Discovered` | Discovered | Found in 1967 in Marburg, Germany, when laboratory workers fell ill from monkeys brought from Uganda. |
| `DISEASE/Marburg virus disease/Causes` | Causes | Sudden fever, then vomiting, diarrhoea and bleeding; about half of those who get it die, and in different outbreaks from a quarter to nearly nine in ten. |
| `DISEASE/Marburg virus disease/Found` | Found | Africa; from Egyptian fruit bats in caves and mines, and from sick people's body fluids. |
| `DISEASE/Marburg virus disease/Prevent` | Prevent | Stay out of bat caves, and isolate patients with careful infection control. |
| `DISEASE/Marburg virus disease/Treat` | Treat | Hospital care; no approved medicine kills the virus. |
| `DISEASE/Marburg virus disease/Fact` | Card fact | It is a cousin of Ebola. |
| `DISEASE/Marburg virus disease/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Liver, Spleen. |

### Crimean-Congo haemorrhagic fever

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Crimean-Congo haemorrhagic fever/Discovered` | Discovered | Described in Crimea in 1944; the same virus was found in the Congo in 1956. |
| `DISEASE/Crimean-Congo haemorrhagic fever/Causes` | Causes | Sudden fever and aches, then bruising and bleeding. |
| `DISEASE/Crimean-Congo haemorrhagic fever/Found` | Found | Africa, the Balkans, the Middle East and Asia; from tick bites and from the blood of slaughtered animals. |
| `DISEASE/Crimean-Congo haemorrhagic fever/Prevent` | Prevent | Use tick repellent, and wear gloves when slaughtering animals. |
| `DISEASE/Crimean-Congo haemorrhagic fever/Treat` | Treat | Hospital care; ribavirin is sometimes used. |
| `DISEASE/Crimean-Congo haemorrhagic fever/Fact` | Card fact | In India it was first confirmed in Gujarat in 2011. |
| `DISEASE/Crimean-Congo haemorrhagic fever/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Liver. |

### Rift Valley fever

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Rift Valley fever/Discovered` | Discovered | Found in 1931 in sheep in the Rift Valley of Kenya. |
| `DISEASE/Rift Valley fever/Causes` | Causes | Most people have a mild fever; a few get eye damage, swelling of the brain, or bleeding. |
| `DISEASE/Rift Valley fever/Found` | Found | Africa and Arabia; from mosquito bites and from the blood of sick livestock. |
| `DISEASE/Rift Valley fever/Prevent` | Prevent | Vaccinate livestock, and avoid mosquito bites. |
| `DISEASE/Rift Valley fever/Treat` | Treat | Hospital care; no medicine kills the virus. |
| `DISEASE/Rift Valley fever/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Liver, Eyes, Brain. |

### Haemorrhagic fever with renal syndrome

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Haemorrhagic fever with renal syndrome/Discovered` | Discovered | Thousands of soldiers caught it in the Korean War; its virus, Hantaan, was found by Ho Wang Lee in 1976. |
| `DISEASE/Haemorrhagic fever with renal syndrome/Causes` | Causes | Fever, then low blood pressure, kidney failure and small bleeds. |
| `DISEASE/Haemorrhagic fever with renal syndrome/Found` | Found | East Asia and Europe; from breathing dust from the droppings of field mice. |
| `DISEASE/Haemorrhagic fever with renal syndrome/Prevent` | Prevent | Keep rodents out of homes, and wet droppings before cleaning. |
| `DISEASE/Haemorrhagic fever with renal syndrome/Treat` | Treat | Hospital care, sometimes dialysis; ribavirin given early helps. |
| `DISEASE/Haemorrhagic fever with renal syndrome/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Kidneys. |

### Nephropathia epidemica

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Nephropathia epidemica/Discovered` | Discovered | A milder form of the same disease, described in Sweden in 1934 and caused by the Puumala virus. |
| `DISEASE/Nephropathia epidemica/Causes` | Causes | Fever, back pain and a short spell of weak kidneys; most people recover fully. |
| `DISEASE/Nephropathia epidemica/Found` | Found | Northern and Central Europe; from the droppings of bank voles. |
| `DISEASE/Nephropathia epidemica/Prevent` | Prevent | Avoid dust from vole droppings in sheds and cabins. |
| `DISEASE/Nephropathia epidemica/Treat` | Treat | Rest and hospital care; most recover within weeks. |
| `DISEASE/Nephropathia epidemica/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Kidneys. |

### Seoul virus infection

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Seoul virus infection/Discovered` | Discovered | Found in rats in Seoul, South Korea, in the early 1980s. |
| `DISEASE/Seoul virus infection/Causes` | Causes | Fever, then trouble with the kidneys and liver; milder than Hantaan. |
| `DISEASE/Seoul virus infection/Found` | Found | Worldwide, wherever brown rats live, pet rats included. |
| `DISEASE/Seoul virus infection/Prevent` | Prevent | Keep rats out of homes, and wash hands after handling pet rats. |
| `DISEASE/Seoul virus infection/Treat` | Treat | Hospital care. |
| `DISEASE/Seoul virus infection/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Kidneys, Liver. |

### Omsk haemorrhagic fever

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Omsk haemorrhagic fever/Discovered` | Discovered | Described in Omsk, in Siberia, in the 1940s. |
| `DISEASE/Omsk haemorrhagic fever/Causes` | Causes | Fever and bleeding, sometimes with lung trouble, and in some a second phase that affects the brain. |
| `DISEASE/Omsk haemorrhagic fever/Found` | Found | Western Siberia; from tick bites and from muskrats. |
| `DISEASE/Omsk haemorrhagic fever/Prevent` | Prevent | Avoid tick bites, and wear gloves when handling muskrats. |
| `DISEASE/Omsk haemorrhagic fever/Treat` | Treat | Hospital care. |
| `DISEASE/Omsk haemorrhagic fever/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Lungs, Brain. |

### Alkhurma haemorrhagic fever

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Alkhurma haemorrhagic fever/Discovered` | Discovered | Found in Saudi Arabia in 1995; it is a close cousin of Kyasanur forest disease. |
| `DISEASE/Alkhurma haemorrhagic fever/Causes` | Causes | Fever, then bleeding, and in some swelling of the brain. |
| `DISEASE/Alkhurma haemorrhagic fever/Found` | Found | Saudi Arabia and Egypt; from tick bites, the blood of sheep and goats, and raw camel milk. |
| `DISEASE/Alkhurma haemorrhagic fever/Prevent` | Prevent | Avoid ticks, wear gloves with livestock, and drink only boiled milk. |
| `DISEASE/Alkhurma haemorrhagic fever/Treat` | Treat | Hospital care. |
| `DISEASE/Alkhurma haemorrhagic fever/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Liver, Brain. |

### Argentine haemorrhagic fever

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Argentine haemorrhagic fever/Discovered` | Discovered | Described among farm workers in Argentina in 1955; its virus, Junín, was found in 1958. |
| `DISEASE/Argentine haemorrhagic fever/Causes` | Causes | Fever and aches, then bleeding and trouble with the nerves. |
| `DISEASE/Argentine haemorrhagic fever/Found` | Found | The farmland of Argentina; from breathing dust from the droppings of field mice. |
| `DISEASE/Argentine haemorrhagic fever/Prevent` | Prevent | A vaccine given to farm workers in Argentina. |
| `DISEASE/Argentine haemorrhagic fever/Treat` | Treat | Plasma from people who have recovered, given early. |
| `DISEASE/Argentine haemorrhagic fever/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Liver, Brain. |

### Bolivian haemorrhagic fever

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Bolivian haemorrhagic fever/Discovered` | Discovered | First recognised in Bolivia in 1959; its virus, called Machupo, was found in 1963. |
| `DISEASE/Bolivian haemorrhagic fever/Causes` | Causes | Fever, then bleeding, shaking and shock. |
| `DISEASE/Bolivian haemorrhagic fever/Found` | Found | Bolivia; from the droppings of a wild mouse, the large vesper mouse. |
| `DISEASE/Bolivian haemorrhagic fever/Prevent` | Prevent | Trapping the mice in towns ended the first big outbreaks. |
| `DISEASE/Bolivian haemorrhagic fever/Treat` | Treat | Hospital care; ribavirin may help. |
| `DISEASE/Bolivian haemorrhagic fever/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Liver, Brain. |

### Venezuelan haemorrhagic fever

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Venezuelan haemorrhagic fever/Discovered` | Discovered | First seen in Venezuela in 1989; its virus is called Guanarito. |
| `DISEASE/Venezuelan haemorrhagic fever/Causes` | Causes | Fever and a sore throat, then bleeding. |
| `DISEASE/Venezuelan haemorrhagic fever/Found` | Found | Venezuela; from the droppings of cane mice. |
| `DISEASE/Venezuelan haemorrhagic fever/Prevent` | Prevent | Keep rodents away from homes and stored grain. |
| `DISEASE/Venezuelan haemorrhagic fever/Treat` | Treat | Hospital care; ribavirin may help. |
| `DISEASE/Venezuelan haemorrhagic fever/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Liver. |

### Brazilian haemorrhagic fever

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Brazilian haemorrhagic fever/Discovered` | Discovered | Its virus, Sabiá, was found in 1990 after a woman near São Paulo died; only a few cases are known. |
| `DISEASE/Brazilian haemorrhagic fever/Causes` | Causes | Fever, then damage to the liver and bleeding. |
| `DISEASE/Brazilian haemorrhagic fever/Found` | Found | Brazil; the rodent that carries it is not known. Two laboratory workers have also caught it. |
| `DISEASE/Brazilian haemorrhagic fever/Prevent` | Prevent | Strict safety in laboratories. |
| `DISEASE/Brazilian haemorrhagic fever/Treat` | Treat | Hospital care; ribavirin may help. |
| `DISEASE/Brazilian haemorrhagic fever/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Liver. |

### Chapare haemorrhagic fever

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Chapare haemorrhagic fever/Discovered` | Discovered | First found in 2003 in the Chapare region of Bolivia; in 2019 it spread from patients to health workers. |
| `DISEASE/Chapare haemorrhagic fever/Causes` | Causes | Fever and aches, then bleeding and sometimes trouble with the brain. |
| `DISEASE/Chapare haemorrhagic fever/Found` | Found | Bolivia; from rodents, and from the body fluids of patients. |
| `DISEASE/Chapare haemorrhagic fever/Prevent` | Prevent | Careful infection control in hospitals. |
| `DISEASE/Chapare haemorrhagic fever/Treat` | Treat | Hospital care. |
| `DISEASE/Chapare haemorrhagic fever/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Liver, Brain. |

### Lujo haemorrhagic fever

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Lujo haemorrhagic fever/Discovered` | Discovered | Found in 2008, when a patient from Lusaka in Zambia was flown to Johannesburg and health workers caught it; its name joins the two cities. |
| `DISEASE/Lujo haemorrhagic fever/Causes` | Causes | Fever and a rash, then bleeding and shock; four of the five people known to have had it died. |
| `DISEASE/Lujo haemorrhagic fever/Found` | Found | Zambia; spread in hospital through body fluids. Its animal host is not known. |
| `DISEASE/Lujo haemorrhagic fever/Prevent` | Prevent | Careful infection control in hospitals. |
| `DISEASE/Lujo haemorrhagic fever/Treat` | Treat | Hospital care; the one survivor was given ribavirin. |
| `DISEASE/Lujo haemorrhagic fever/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Liver. |

### Severe fever with thrombocytopenia syndrome

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Severe fever with thrombocytopenia syndrome/Discovered` | Discovered | Found in China in 2009. |
| `DISEASE/Severe fever with thrombocytopenia syndrome/Causes` | Causes | Fever, vomiting, and too few platelets, the cells that stop bleeding. |
| `DISEASE/Severe fever with thrombocytopenia syndrome/Found` | Found | China, Korea and Japan; from tick bites, and sometimes from the blood of patients. |
| `DISEASE/Severe fever with thrombocytopenia syndrome/Prevent` | Prevent | Avoid tick bites. |
| `DISEASE/Severe fever with thrombocytopenia syndrome/Treat` | Treat | Hospital care; in 2024 Japan approved the first medicine for it, favipiravir. |
| `DISEASE/Severe fever with thrombocytopenia syndrome/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Bone Marrow, Liver. |

### Sudan virus disease

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Sudan virus disease/Discovered` | Discovered | First seen in South Sudan in 1976, the same year as Ebola in Zaire; it is a separate virus of the same family. |
| `DISEASE/Sudan virus disease/Causes` | Causes | Fever, then vomiting, diarrhoea and bleeding; about half of those who get it die. |
| `DISEASE/Sudan virus disease/Found` | Found | East Africa, with outbreaks in Uganda in 2022 and 2025; from sick people's body fluids. |
| `DISEASE/Sudan virus disease/Prevent` | Prevent | Isolating patients and tracing their contacts; the Ebola vaccine does not protect against it. |
| `DISEASE/Sudan virus disease/Treat` | Treat | Hospital care; there is no approved medicine. |
| `DISEASE/Sudan virus disease/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Liver, Spleen. |

### Bundibugyo virus disease

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Bundibugyo virus disease/Discovered` | Discovered | Found in 2007 in Bundibugyo, in Uganda. |
| `DISEASE/Bundibugyo virus disease/Causes` | Causes | Like Ebola. In the 2026 outbreak about half of the people confirmed to have it died. |
| `DISEASE/Bundibugyo virus disease/Found` | Found | Central and East Africa; its 2026 outbreak in the Democratic Republic of the Congo, the largest ever, reached other countries. From sick people's body fluids. |
| `DISEASE/Bundibugyo virus disease/Prevent` | Prevent | Isolating patients and tracing their contacts. |
| `DISEASE/Bundibugyo virus disease/Treat` | Treat | Hospital care; vaccines and medicines for it are still being tested. |
| `DISEASE/Bundibugyo virus disease/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Liver, Spleen. |

### Taï Forest virus disease

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Taï Forest virus disease/Discovered` | Discovered | Only one person is known to have had it: a scientist in Côte d'Ivoire in 1994, who had examined a dead chimpanzee. |
| `DISEASE/Taï Forest virus disease/Causes` | Causes | Fever, diarrhoea and a rash; she recovered. |
| `DISEASE/Taï Forest virus disease/Found` | Found | The Taï Forest of Côte d'Ivoire, in chimpanzees. |
| `DISEASE/Taï Forest virus disease/Prevent` | Prevent | Gloves and protective clothing when handling sick or dead wild animals. |
| `DISEASE/Taï Forest virus disease/Treat` | Treat | Hospital care; she survived. |
| `DISEASE/Taï Forest virus disease/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Liver. |

### Chancroid

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Chancroid/Discovered` | Discovered | Its bacterium, Haemophilus ducreyi, was found by Augusto Ducrey in Naples in 1889. |
| `DISEASE/Chancroid/Causes` | Causes | Painful sores on the genitals, and painful swollen glands in the groin. |
| `DISEASE/Chancroid/Found` | Found | Once common in Africa and Asia, now rare; passed on during sex. |
| `DISEASE/Chancroid/Prevent` | Prevent | Condoms, and treating partners at the same time. |
| `DISEASE/Chancroid/Treat` | Treat | A single dose of the antibiotic azithromycin. |
| `DISEASE/Chancroid/Fact` | Card fact | Open sores make it much easier to catch HIV. |
| `DISEASE/Chancroid/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Urinary and reproductive tract. |

### Lymphogranuloma venereum

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Lymphogranuloma venereum/Discovered` | Discovered | Caused by its own strains of Chlamydia trachomatis, which live inside cells; described in 1913. |
| `DISEASE/Lymphogranuloma venereum/Causes` | Causes | A small painless sore, then large painful glands in the groin that can burst. |
| `DISEASE/Lymphogranuloma venereum/Found` | Found | Tropical countries, and outbreaks in cities worldwide; passed on during sex. |
| `DISEASE/Lymphogranuloma venereum/Prevent` | Prevent | Condoms, and testing and treating partners. |
| `DISEASE/Lymphogranuloma venereum/Treat` | Treat | Three weeks of the antibiotic doxycycline. |
| `DISEASE/Lymphogranuloma venereum/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Urinary and reproductive tract. |

### Donovanosis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Donovanosis/Discovered` | Discovered | Named after Charles Donovan, who saw the bacteria inside white blood cells in Madras in 1905. |
| `DISEASE/Donovanosis/Causes` | Causes | Beefy red sores on the genitals that grow slowly and bleed easily, without pain. |
| `DISEASE/Donovanosis/Found` | Found | Once common in parts of India, Papua New Guinea, southern Africa and Brazil; now rare. Passed on during sex. |
| `DISEASE/Donovanosis/Prevent` | Prevent | Condoms, and treating partners. |
| `DISEASE/Donovanosis/Treat` | Treat | The antibiotic azithromycin, until the sores have healed. |
| `DISEASE/Donovanosis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Urinary and reproductive tract, Skin. |

### Mycoplasma genitalium infection

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Mycoplasma genitalium infection/Discovered` | Discovered | Found in 1981; one of the smallest bacteria known, with no cell wall. |
| `DISEASE/Mycoplasma genitalium infection/Causes` | Causes | Often no signs; it can cause a burning feeling when passing urine, and swelling inside the pelvis. |
| `DISEASE/Mycoplasma genitalium infection/Found` | Found | Everywhere; passed on during sex. |
| `DISEASE/Mycoplasma genitalium infection/Prevent` | Prevent | Condoms. |
| `DISEASE/Mycoplasma genitalium infection/Treat` | Treat | Antibiotics chosen with care, because it has learned to resist many of them. |
| `DISEASE/Mycoplasma genitalium infection/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Urinary and reproductive tract. |

### Bacterial vaginosis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Bacterial vaginosis/Discovered` | Discovered | Described by Herman Gardner and Charles Dukes in 1955. |
| `DISEASE/Bacterial vaginosis/Causes` | Causes | A thin discharge with a fishy smell. The helpful bacteria of the vagina are crowded out by others. |
| `DISEASE/Bacterial vaginosis/Found` | Found | Everywhere; very common. It is linked to sex. |
| `DISEASE/Bacterial vaginosis/Prevent` | Prevent | Avoid douching, which washes away the helpful bacteria. |
| `DISEASE/Bacterial vaginosis/Treat` | Treat | The antibiotic metronidazole. It often comes back; treating a male partner too can help to stop that. |
| `DISEASE/Bacterial vaginosis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Urinary and reproductive tract. |

### Genital thrush

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Genital thrush/Discovered` | Discovered | Caused by the yeast Candida, which lives harmlessly on most people until it grows too much. |
| `DISEASE/Genital thrush/Causes` | Causes | Itching, soreness and a thick white discharge. |
| `DISEASE/Genital thrush/Found` | Found | Everywhere; more common after antibiotics, in pregnancy and with diabetes. |
| `DISEASE/Genital thrush/Prevent` | Prevent | Loose cotton underwear, and taking antibiotics only when they are needed. |
| `DISEASE/Genital thrush/Treat` | Treat | Antifungal cream or a tablet of fluconazole. |
| `DISEASE/Genital thrush/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Urinary and reproductive tract. |

### Genital warts

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Genital warts/Discovered` | Discovered | Caused mostly by papillomavirus types 6 and 11, not the types that cause cancer. |
| `DISEASE/Genital warts/Causes` | Causes | Small, painless lumps on or around the genitals. |
| `DISEASE/Genital warts/Found` | Found | Everywhere; spread by skin to skin contact during sex. |
| `DISEASE/Genital warts/Prevent` | Prevent | HPV vaccines that include these types, as India's Cervavac does. |
| `DISEASE/Genital warts/Treat` | Treat | Creams, freezing, or removal by a doctor; they can come back. |
| `DISEASE/Genital warts/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Urinary and reproductive tract, Skin. |

### Pubic lice

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Pubic lice/Discovered` | Discovered | Tiny crab-shaped insects that cling to coarse body hair. |
| `DISEASE/Pubic lice/Causes` | Causes | Itching in the groin, and lice or their eggs seen on the hairs. |
| `DISEASE/Pubic lice/Found` | Found | Everywhere; spread by close body contact, sometimes by shared bedding or towels. |
| `DISEASE/Pubic lice/Prevent` | Prevent | Avoid close contact until both partners are treated; wash bedding hot. |
| `DISEASE/Pubic lice/Treat` | Treat | A lotion that kills lice, used again a week later. Coating and striking it is a simplification of this game: in life the body reacts to its bites, but does not kill it that way. |
| `DISEASE/Pubic lice/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Skin. |

### HTLV-1 infection

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/HTLV-1 infection/Discovered` | Discovered | The first human retrovirus to be found, in 1980 by Robert Gallo's team; Japanese scientists linked it to a leukaemia. |
| `DISEASE/HTLV-1 infection/Causes` | Causes | Most people never fall ill. A few get a leukaemia, or a slow stiffening and weakness of the legs, decades later. |
| `DISEASE/HTLV-1 infection/Found` | Found | Japan, the Caribbean, South America, West Africa, Iran and Aboriginal Australia; passed by sex, by blood and from mother to baby through breast milk. |
| `DISEASE/HTLV-1 infection/Prevent` | Prevent | Condoms, screened blood, and avoiding breastfeeding where a mother has it. |
| `DISEASE/HTLV-1 infection/Treat` | Treat | No medicine clears it; doctors treat the illnesses it causes. |
| `DISEASE/HTLV-1 infection/Fact` | Card fact | It hides inside the very T-cells that should fight it, as HIV does. |
| `DISEASE/HTLV-1 infection/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Bone Marrow, Brain. |

### Urogenital schistosomiasis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Urogenital schistosomiasis/Discovered` | Discovered | Theodor Bilharz found its worm, Schistosoma haematobium, in Cairo in 1851. |
| `DISEASE/Urogenital schistosomiasis/Causes` | Causes | Blood in the urine. Over years it scars the bladder and kidneys, and can lead to bladder cancer. |
| `DISEASE/Urogenital schistosomiasis/Found` | Found | Africa and the Middle East; its larvae burrow through the skin of people wading in fresh water where certain snails live. |
| `DISEASE/Urogenital schistosomiasis/Prevent` | Prevent | Toilets that keep urine and faeces out of rivers and lakes, and safe water to wash in. |
| `DISEASE/Urogenital schistosomiasis/Treat` | Treat | The worm-killing medicine praziquantel. |
| `DISEASE/Urogenital schistosomiasis/Fact` | Card fact | Scars it leaves in women's genitals may make it easier to catch HIV. |
| `DISEASE/Urogenital schistosomiasis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Urinary and reproductive tract, Kidneys. |

### Urinary infection (Staph saprophyticus)

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Urinary infection (Staph saprophyticus)/Discovered` | Discovered | A staphylococcus that lives on the skin and in the gut; after E. coli it is a common cause of bladder infections in young women. |
| `DISEASE/Urinary infection (Staph saprophyticus)/Causes` | Causes | Burning when passing urine, and needing to go often. |
| `DISEASE/Urinary infection (Staph saprophyticus)/Found` | Found | Everywhere; often after sex, which can push skin bacteria up the urethra. |
| `DISEASE/Urinary infection (Staph saprophyticus)/Prevent` | Prevent | Passing urine soon after sex, and drinking plenty of water. |
| `DISEASE/Urinary infection (Staph saprophyticus)/Treat` | Treat | A short course of antibiotics. |
| `DISEASE/Urinary infection (Staph saprophyticus)/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Urinary and reproductive tract. |

### Urinary infection (Proteus)

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Urinary infection (Proteus)/Discovered` | Discovered | Named in 1885 after Proteus, a Greek sea god who kept changing shape, because the bacteria change shape too. |
| `DISEASE/Urinary infection (Proteus)/Causes` | Causes | A bladder or kidney infection. It makes the urine alkaline, so hard stones grow in the kidneys. |
| `DISEASE/Urinary infection (Proteus)/Found` | Found | Everywhere; from the gut, most often in people with a urine catheter. |
| `DISEASE/Urinary infection (Proteus)/Prevent` | Prevent | Taking out a catheter as soon as it is no longer needed. |
| `DISEASE/Urinary infection (Proteus)/Treat` | Treat | Antibiotics, and removing any stones it has made. |
| `DISEASE/Urinary infection (Proteus)/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Urinary and reproductive tract, Kidneys. |

### Genitourinary tuberculosis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Genitourinary tuberculosis/Discovered` | Discovered | Tuberculosis that travels in the blood from the lungs to the kidneys and the reproductive organs. |
| `DISEASE/Genitourinary tuberculosis/Causes` | Causes | Pain and blood in the urine, or no signs at all; in women it can scar the tubes and cause infertility. |
| `DISEASE/Genitourinary tuberculosis/Found` | Found | Wherever tuberculosis is common, India among them; it shows years after the germ was breathed in. |
| `DISEASE/Genitourinary tuberculosis/Prevent` | Prevent | Finding and treating tuberculosis early, and the BCG vaccine for babies. |
| `DISEASE/Genitourinary tuberculosis/Treat` | Treat | Six months or more of tuberculosis medicines, free in India. |
| `DISEASE/Genitourinary tuberculosis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Urinary and reproductive tract, Kidneys. |

### Puerperal fever

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Puerperal fever/Discovered` | Discovered | In 1847 Ignaz Semmelweis showed that doctors' unwashed hands were carrying it to mothers in Vienna. |
| `DISEASE/Puerperal fever/Causes` | Causes | A fever after childbirth, as bacteria, often Streptococcus pyogenes, infect the womb and enter the blood. |
| `DISEASE/Puerperal fever/Found` | Found | Anywhere a birth is not clean; it once killed many mothers in hospitals. |
| `DISEASE/Puerperal fever/Prevent` | Prevent | Washing hands, clean birth, and clean instruments. |
| `DISEASE/Puerperal fever/Treat` | Treat | Antibiotics, in hospital. |
| `DISEASE/Puerperal fever/Fact` | Card fact | Semmelweis was mocked in his lifetime; handwashing is now a pillar of medicine. |
| `DISEASE/Puerperal fever/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Urinary and reproductive tract. |

### Haemorrhagic cystitis (adenovirus)

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Haemorrhagic cystitis (adenovirus)/Discovered` | Discovered | Adenoviruses, found in 1953, are best known for colds; some types infect the bladder. |
| `DISEASE/Haemorrhagic cystitis (adenovirus)/Causes` | Causes | Blood in the urine and pain passing it, mostly in boys, and in people after a transplant. |
| `DISEASE/Haemorrhagic cystitis (adenovirus)/Found` | Found | Everywhere; spread by coughs, hands and faeces. |
| `DISEASE/Haemorrhagic cystitis (adenovirus)/Prevent` | Prevent | Washing hands. |
| `DISEASE/Haemorrhagic cystitis (adenovirus)/Treat` | Treat | It usually clears by itself in a week or two; the antiviral cidofovir in transplant patients. |
| `DISEASE/Haemorrhagic cystitis (adenovirus)/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Urinary and reproductive tract. |

### Pseudomonas pneumonia

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Pseudomonas pneumonia/Discovered` | Discovered | Pseudomonas aeruginosa was named in 1872, from the Latin for the green rust of copper; it turns pus blue-green. |
| `DISEASE/Pseudomonas pneumonia/Causes` | Causes | A severe pneumonia, most often in people on a breathing machine in intensive care. |
| `DISEASE/Pseudomonas pneumonia/Found` | Found | Hospitals everywhere; it lives in sinks, taps and damp equipment. |
| `DISEASE/Pseudomonas pneumonia/Prevent` | Prevent | Clean equipment and hands, and taking people off breathing machines as soon as possible. |
| `DISEASE/Pseudomonas pneumonia/Treat` | Treat | Antibiotics chosen with care, because it resists many of them. |
| `DISEASE/Pseudomonas pneumonia/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Lungs. |

### Acinetobacter infection

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Acinetobacter infection/Discovered` | Discovered | Acinetobacter baumannii infected so many soldiers wounded in Iraq that it was nicknamed Iraqibacter. |
| `DISEASE/Acinetobacter infection/Causes` | Causes | Infections of wounds, the lungs and the blood, mostly in intensive care. |
| `DISEASE/Acinetobacter infection/Found` | Found | Hospitals everywhere; it survives for weeks on dry surfaces. |
| `DISEASE/Acinetobacter infection/Prevent` | Prevent | Cleaning hands, beds and equipment, and using antibiotics only when needed. |
| `DISEASE/Acinetobacter infection/Treat` | Treat | Antibiotics, though some strains resist almost all of them. |
| `DISEASE/Acinetobacter infection/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Lungs, Skin. |

### Candida auris infection

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Candida auris infection/Discovered` | Discovered | Found in 2009 in the ear of a patient in Japan; it then appeared on several continents at once. |
| `DISEASE/Candida auris infection/Causes` | Causes | Infections of the blood and of wounds, in people who are already very ill. |
| `DISEASE/Candida auris infection/Found` | Found | Hospitals and care homes worldwide, India among them; it spreads on skin, hands and surfaces. |
| `DISEASE/Candida auris infection/Prevent` | Prevent | Careful cleaning, and keeping patients who carry it apart. |
| `DISEASE/Candida auris infection/Treat` | Treat | Antifungal medicines, though many strains resist them. |
| `DISEASE/Candida auris infection/Fact` | Card fact | Unlike most yeasts, it spreads easily from patient to patient. |
| `DISEASE/Candida auris infection/CanInfect` | Can infect (game simplification) | In the game, this disease can damage any organ. |

### Fusariosis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Fusariosis/Discovered` | Discovered | Fusarium moulds live in soil and on plants, and usually infect crops, not people. |
| `DISEASE/Fusariosis/Causes` | Causes | In a body with very few neutrophils, painful dark skin spots and pneumonia, with the mould in the blood. |
| `DISEASE/Fusariosis/Found` | Found | Everywhere; from breathing in spores or through broken skin. |
| `DISEASE/Fusariosis/Prevent` | Prevent | Clean air and water for patients during cancer treatment. |
| `DISEASE/Fusariosis/Treat` | Treat | Antifungal medicines such as voriconazole, and the return of the neutrophils. |
| `DISEASE/Fusariosis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Skin, Lungs. |

### Talaromycosis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Talaromycosis/Discovered` | Discovered | Its fungus was found in 1956 in bamboo rats in Vietnam. |
| `DISEASE/Talaromycosis/Causes` | Causes | Fever, weight loss, a cough and skin bumps with a dip in the middle, in people with advanced HIV. |
| `DISEASE/Talaromycosis/Found` | Found | Southeast Asia, southern China and northeast India, Manipur among them; from breathing in its spores. |
| `DISEASE/Talaromycosis/Prevent` | Prevent | Treating HIV early, so the body stays strong. |
| `DISEASE/Talaromycosis/Treat` | Treat | The antifungal amphotericin B, then itraconazole. |
| `DISEASE/Talaromycosis/Fact` | Card fact | The fungus hides and grows inside macrophages. |
| `DISEASE/Talaromycosis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Lungs, Skin, Liver. |

### Mycobacterium avium complex

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Mycobacterium avium complex/Discovered` | Discovered | Cousins of the tuberculosis bacterium, found in soil and water; first seen in birds. |
| `DISEASE/Mycobacterium avium complex/Causes` | Causes | In advanced HIV, fever, sweats, weight loss and diarrhoea, as the bacteria spread through the body. |
| `DISEASE/Mycobacterium avium complex/Found` | Found | Everywhere; swallowed or breathed in from water and soil. |
| `DISEASE/Mycobacterium avium complex/Prevent` | Prevent | Treating HIV early; preventive antibiotics when the helper T-cell count is very low. |
| `DISEASE/Mycobacterium avium complex/Treat` | Treat | Several antibiotics together, for months. |
| `DISEASE/Mycobacterium avium complex/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Bone Marrow, Liver, Lungs. |

### Progressive multifocal leukoencephalopathy

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Progressive multifocal leukoencephalopathy/Discovered` | Discovered | Caused by the JC virus, named in 1971 after the initials of the patient it was found in. |
| `DISEASE/Progressive multifocal leukoencephalopathy/Causes` | Causes | Weakness, clumsiness and trouble with speech or sight, as the virus destroys the brain's white matter. |
| `DISEASE/Progressive multifocal leukoencephalopathy/Found` | Found | Most people carry the JC virus quietly from childhood; it attacks only a body whose defences are very weak. |
| `DISEASE/Progressive multifocal leukoencephalopathy/Prevent` | Prevent | Keeping the immune system strong: treating HIV, and care with medicines that weaken it. |
| `DISEASE/Progressive multifocal leukoencephalopathy/Treat` | Treat | No medicine kills the virus; the body recovers only if its defences come back. |
| `DISEASE/Progressive multifocal leukoencephalopathy/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Brain. |

### BK virus nephropathy

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/BK virus nephropathy/Discovered` | Discovered | The BK virus was found in 1971 in the urine of a kidney transplant patient, and named after his initials. |
| `DISEASE/BK virus nephropathy/Causes` | Causes | Damage to a transplanted kidney, sometimes enough to lose it, and blood in the urine. |
| `DISEASE/BK virus nephropathy/Found` | Found | Most people catch it quietly as children; it wakes up when transplant medicines weaken the body. |
| `DISEASE/BK virus nephropathy/Prevent` | Prevent | Regular urine and blood tests after a kidney transplant. |
| `DISEASE/BK virus nephropathy/Treat` | Treat | Lowering the transplant medicines so the body can fight it. |
| `DISEASE/BK virus nephropathy/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Kidneys, Urinary and reproductive tract. |

### Kaposi sarcoma

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Kaposi sarcoma/Discovered` | Discovered | Moritz Kaposi described it in 1872; its herpesvirus was found in 1994. |
| `DISEASE/Kaposi sarcoma/Causes` | Causes | Purple patches on the skin and in the mouth, gut and lungs: a cancer of the cells that line blood vessels. |
| `DISEASE/Kaposi sarcoma/Found` | Found | Its virus is spread mostly in saliva; it causes the cancer mainly in advanced HIV, and in parts of Africa. |
| `DISEASE/Kaposi sarcoma/Prevent` | Prevent | Treating HIV early. |
| `DISEASE/Kaposi sarcoma/Treat` | Treat | Treating HIV, which often makes it shrink, and cancer medicines. |
| `DISEASE/Kaposi sarcoma/Fact` | Card fact | It was one of the first signs, in 1981, that a new disease, AIDS, had appeared. |
| `DISEASE/Kaposi sarcoma/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Skin, Gut, Lungs. |

### CMV retinitis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/CMV retinitis/Discovered` | Discovered | Cytomegalovirus, which most people carry quietly, waking up in the eye of a weakened body. |
| `DISEASE/CMV retinitis/Causes` | Causes | Floaters, flashes and blurred patches, then blindness if it is not treated. |
| `DISEASE/CMV retinitis/Found` | Found | In people with advanced HIV or after a transplant. |
| `DISEASE/CMV retinitis/Prevent` | Prevent | Treating HIV early, and eye checks when the helper T-cell count is low. |
| `DISEASE/CMV retinitis/Treat` | Treat | Antiviral medicines such as ganciclovir. |
| `DISEASE/CMV retinitis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Eyes. |

### Cystoisosporiasis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Cystoisosporiasis/Discovered` | Discovered | Its parasite, Cystoisospora belli, lives and multiplies inside the cells lining the gut. |
| `DISEASE/Cystoisosporiasis/Causes` | Causes | Watery diarrhoea that goes on for weeks in people with advanced HIV. |
| `DISEASE/Cystoisosporiasis/Found` | Found | Warm countries, India among them; from food or water soiled by faeces. |
| `DISEASE/Cystoisosporiasis/Prevent` | Prevent | Clean water and food, and treating HIV. |
| `DISEASE/Cystoisosporiasis/Treat` | Treat | The antibiotic co-trimoxazole. |
| `DISEASE/Cystoisosporiasis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Gut. |

### Microsporidiosis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Microsporidiosis/Discovered` | Discovered | Microsporidia are tiny relatives of fungi that live inside other cells; first seen in silkworms in the 1850s. |
| `DISEASE/Microsporidiosis/Causes` | Causes | Long-lasting diarrhoea, and sometimes sore eyes, in people with advanced HIV. |
| `DISEASE/Microsporidiosis/Found` | Found | Everywhere; from food and water soiled by faeces. |
| `DISEASE/Microsporidiosis/Prevent` | Prevent | Clean water, and treating HIV. |
| `DISEASE/Microsporidiosis/Treat` | Treat | Albendazole for some kinds, and treating HIV. |
| `DISEASE/Microsporidiosis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Gut, Eyes. |

### Nocardiosis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Nocardiosis/Discovered` | Discovered | Edmond Nocard found Nocardia in cattle in 1888; it lives in soil. |
| `DISEASE/Nocardiosis/Causes` | Causes | A slow pneumonia, and abscesses that can spread to the brain, in people on transplant medicines or steroids. |
| `DISEASE/Nocardiosis/Found` | Found | Everywhere; from breathing in soil dust. |
| `DISEASE/Nocardiosis/Prevent` | Prevent | Preventive antibiotics for some transplant patients. |
| `DISEASE/Nocardiosis/Treat` | Treat | Months of the antibiotic co-trimoxazole. |
| `DISEASE/Nocardiosis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Lungs, Brain. |

### Bacillary angiomatosis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Bacillary angiomatosis/Discovered` | Discovered | Caused by Bartonella, the same bacteria as cat-scratch disease; recognised in the 1980s in people with AIDS. |
| `DISEASE/Bacillary angiomatosis/Causes` | Causes | Red or purple lumps on the skin, made of tangles of new blood vessels, and sometimes in the liver. |
| `DISEASE/Bacillary angiomatosis/Found` | Found | Wherever there are cats and their fleas, or body lice; it harms mostly people with advanced HIV. |
| `DISEASE/Bacillary angiomatosis/Prevent` | Prevent | Treating HIV, and keeping cats free of fleas and people free of lice. |
| `DISEASE/Bacillary angiomatosis/Treat` | Treat | Weeks of antibiotics such as doxycycline. |
| `DISEASE/Bacillary angiomatosis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Skin, Liver. |

### Mycobacterium abscessus infection

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Mycobacterium abscessus infection/Discovered` | Discovered | A fast-growing cousin of the tuberculosis bacterium, found in water and soil. |
| `DISEASE/Mycobacterium abscessus infection/Causes` | Causes | Lung infections in people with damaged lungs, and skin infections after surgery or injections. |
| `DISEASE/Mycobacterium abscessus infection/Found` | Found | Everywhere; from water, including hospital water. |
| `DISEASE/Mycobacterium abscessus infection/Prevent` | Prevent | Sterile instruments, and using sterile water in procedures. |
| `DISEASE/Mycobacterium abscessus infection/Treat` | Treat | Several antibiotics together for many months; it resists most of them. |
| `DISEASE/Mycobacterium abscessus infection/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Skin, Lungs. |

### Oroya fever

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Oroya fever/Discovered` | Discovered | In 1885 the medical student Daniel Carrion infected himself to show that Oroya fever and the skin bumps called verruga are one disease, and died of it. |
| `DISEASE/Oroya fever/Causes` | Causes | Fever and a sudden loss of red blood cells, which the bacteria live on; later, red bumps on the skin. |
| `DISEASE/Oroya fever/Found` | Found | Valleys of the Andes in Peru, Ecuador and Colombia; from the bite of a sandfly. |
| `DISEASE/Oroya fever/Prevent` | Prevent | Insect repellent and nets against sandflies at night. |
| `DISEASE/Oroya fever/Treat` | Treat | Antibiotics such as ciprofloxacin, and blood transfusion when needed. |
| `DISEASE/Oroya fever/Fact` | Card fact | It is also called Carrion disease, after the student who gave his life to study it. |
| `DISEASE/Oroya fever/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Bone Marrow, Skin. |

### Borrelia miyamotoi disease

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Borrelia miyamotoi disease/Discovered` | Discovered | Found in ticks in Japan in 1995, and first known to make people ill in Russia in 2011. |
| `DISEASE/Borrelia miyamotoi disease/Causes` | Causes | Fever, chills, headache and aches that can come back; rarely, swelling round the brain. |
| `DISEASE/Borrelia miyamotoi disease/Found` | Found | Europe, Asia and North America; from the bite of the same ticks that spread Lyme disease. |
| `DISEASE/Borrelia miyamotoi disease/Prevent` | Prevent | Covering skin in woodland, and checking for ticks after. |
| `DISEASE/Borrelia miyamotoi disease/Treat` | Treat | Antibiotics such as doxycycline. |
| `DISEASE/Borrelia miyamotoi disease/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Spleen, Brain. |

### Louse-borne relapsing fever

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Louse-borne relapsing fever/Discovered` | Discovered | Otto Obermeier saw its spiral bacteria in the blood of patients in Berlin in 1868. |
| `DISEASE/Louse-borne relapsing fever/Causes` | Causes | Bouts of high fever that stop and then come back, because the bacteria keep changing their coat. |
| `DISEASE/Louse-borne relapsing fever/Found` | Found | Ethiopia, Sudan and among refugees; when body lice are crushed into a scratch. |
| `DISEASE/Louse-borne relapsing fever/Prevent` | Prevent | Getting rid of body lice: washing clothes and bedding in hot water. |
| `DISEASE/Louse-borne relapsing fever/Treat` | Treat | A single dose of an antibiotic, watched carefully, since killing the bacteria can cause a sudden shaking reaction. |
| `DISEASE/Louse-borne relapsing fever/Fact` | Card fact | Each new coat fools the antibodies made against the last one, which is why the fever comes back. |
| `DISEASE/Louse-borne relapsing fever/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Spleen, Liver, Brain. |

### Sennetsu fever

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Sennetsu fever/Discovered` | Discovered | First described in Japan in 1954, and caused by Neorickettsia sennetsu, which lives inside white blood cells. |
| `DISEASE/Sennetsu fever/Causes` | Causes | Fever, tiredness and swollen glands, much like glandular fever. |
| `DISEASE/Sennetsu fever/Found` | Found | Japan, Malaysia and Laos; from eating raw fish that carry flukes with the bacterium inside them. |
| `DISEASE/Sennetsu fever/Prevent` | Prevent | Eating fish well cooked. |
| `DISEASE/Sennetsu fever/Treat` | Treat | The antibiotic doxycycline. |
| `DISEASE/Sennetsu fever/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Bone Marrow. |

### Capnocytophaga infection

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Capnocytophaga infection/Discovered` | Discovered | Capnocytophaga canimorsus lives harmlessly in the mouths of most dogs and cats; canimorsus means dog bite. |
| `DISEASE/Capnocytophaga infection/Causes` | Causes | A sudden infection of the blood after a bite, which can spread to the heart and the brain. |
| `DISEASE/Capnocytophaga infection/Found` | Found | Everywhere there are dogs and cats; most at risk are people without a working spleen. |
| `DISEASE/Capnocytophaga infection/Prevent` | Prevent | Washing any bite well, and seeing a doctor soon, especially without a spleen. |
| `DISEASE/Capnocytophaga infection/Treat` | Treat | Antibiotics given quickly. |
| `DISEASE/Capnocytophaga infection/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Heart, Brain. |

### Chromobacterium infection

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Chromobacterium infection/Discovered` | Discovered | Chromobacterium violaceum makes a violet colour; it lives in warm soil and water. |
| `DISEASE/Chromobacterium infection/Causes` | Causes | A sore where it entered, then abscesses in the liver and lungs and an infection of the blood. |
| `DISEASE/Chromobacterium infection/Found` | Found | Tropical and warm places, India among them; through a cut in dirty water or soil. |
| `DISEASE/Chromobacterium infection/Prevent` | Prevent | Cleaning cuts that touched muddy water. |
| `DISEASE/Chromobacterium infection/Treat` | Treat | Long courses of antibiotics; it resists many common ones. |
| `DISEASE/Chromobacterium infection/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Liver, Lungs. |

### Cronobacter infection

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Cronobacter infection/Discovered` | Discovered | Cronobacter sakazakii survives in dry places, including powdered baby milk. |
| `DISEASE/Cronobacter infection/Causes` | Causes | In newborn babies, an infection of the blood and the coverings of the brain. |
| `DISEASE/Cronobacter infection/Found` | Found | Everywhere; from powdered infant formula made up with water that was not hot enough. |
| `DISEASE/Cronobacter infection/Prevent` | Prevent | Making up formula with water that has boiled and cooled to no less than 70 degrees, and using it soon. |
| `DISEASE/Cronobacter infection/Treat` | Treat | Antibiotics in hospital. |
| `DISEASE/Cronobacter infection/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Brain. |

### Aeromonas infection

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Aeromonas infection/Discovered` | Discovered | Aeromonas bacteria live in fresh and salty water all over the world. |
| `DISEASE/Aeromonas infection/Causes` | Causes | Watery diarrhoea, and sometimes an infected wound after an injury in water. |
| `DISEASE/Aeromonas infection/Found` | Found | Everywhere there is water; from drinking it or eating food washed in it. |
| `DISEASE/Aeromonas infection/Prevent` | Prevent | Clean drinking water. |
| `DISEASE/Aeromonas infection/Treat` | Treat | Fluids; antibiotics only for severe illness. |
| `DISEASE/Aeromonas infection/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Gut. |

### Strep zooepidemicus infection

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Strep zooepidemicus infection/Discovered` | Discovered | A streptococcus that mostly infects horses and other animals. |
| `DISEASE/Strep zooepidemicus infection/Causes` | Causes | Infection of the blood, the coverings of the brain or the heart's valves. |
| `DISEASE/Strep zooepidemicus infection/Found` | Found | Everywhere; from unpasteurised milk and cheese, or from close contact with horses. |
| `DISEASE/Strep zooepidemicus infection/Prevent` | Prevent | Drinking milk that has been pasteurised or boiled. |
| `DISEASE/Strep zooepidemicus infection/Treat` | Treat | Antibiotics such as penicillin. |
| `DISEASE/Strep zooepidemicus infection/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Brain, Heart. |

### African tick-bite fever

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/African tick-bite fever/Discovered` | Discovered | Its bacterium, Rickettsia africae, was named in 1996. |
| `DISEASE/African tick-bite fever/Causes` | Causes | Fever, headache, and a black scab where the tick bit, often with more than one. |
| `DISEASE/African tick-bite fever/Found` | Found | Southern Africa and the Caribbean; from the bites of cattle ticks. |
| `DISEASE/African tick-bite fever/Prevent` | Prevent | Repellent and covered legs in the bush. |
| `DISEASE/African tick-bite fever/Treat` | Treat | The antibiotic doxycycline. |
| `DISEASE/African tick-bite fever/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Skin. |

### Balamuthia encephalitis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Balamuthia encephalitis/Discovered` | Discovered | Balamuthia mandrillaris was found in 1986 in the brain of a mandrill that died at San Diego Zoo. |
| `DISEASE/Balamuthia encephalitis/Causes` | Causes | Sometimes a skin sore first, then a slow, very dangerous infection of the brain. |
| `DISEASE/Balamuthia encephalitis/Found` | Found | Everywhere; an amoeba of soil that enters through broken skin or is breathed in. |
| `DISEASE/Balamuthia encephalitis/Prevent` | Prevent | No sure way; cleaning wounds that touched soil. |
| `DISEASE/Balamuthia encephalitis/Treat` | Treat | Several medicines together, including miltefosine; few survive. |
| `DISEASE/Balamuthia encephalitis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Brain, Skin. |

### Banna virus encephalitis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Banna virus encephalitis/Discovered` | Discovered | First taken from a patient in Banna, in southern China, in 1987. |
| `DISEASE/Banna virus encephalitis/Causes` | Causes | Fever, headache, and sometimes swelling of the brain. |
| `DISEASE/Banna virus encephalitis/Found` | Found | China and Southeast Asia; from mosquito bites. |
| `DISEASE/Banna virus encephalitis/Prevent` | Prevent | Nets and repellent against mosquitoes. |
| `DISEASE/Banna virus encephalitis/Treat` | Treat | No medicine kills it; care in hospital. |
| `DISEASE/Banna virus encephalitis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Brain. |

### Borna disease virus encephalitis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Borna disease virus encephalitis/Discovered` | Discovered | Named after Borna, a town in Germany where it killed many horses in the 1880s; first shown to kill people in 2018. |
| `DISEASE/Borna disease virus encephalitis/Causes` | Causes | A swelling of the brain that is almost always deadly. |
| `DISEASE/Borna disease virus encephalitis/Found` | Found | Parts of Germany and nearby; carried by the bicoloured white-toothed shrew, and how people catch it is not yet known. |
| `DISEASE/Borna disease virus encephalitis/Prevent` | Prevent | Avoiding contact with shrews and their droppings. |
| `DISEASE/Borna disease virus encephalitis/Treat` | Treat | No medicine kills it. |
| `DISEASE/Borna disease virus encephalitis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Brain. |

### Bourbon virus disease

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Bourbon virus disease/Discovered` | Discovered | Found in 2014 in a man from Bourbon County in Kansas, in the United States. |
| `DISEASE/Bourbon virus disease/Causes` | Causes | Fever, tiredness, a rash, and a fall in white blood cells and platelets. |
| `DISEASE/Bourbon virus disease/Found` | Found | The middle of the United States; from the bite of the lone star tick. |
| `DISEASE/Bourbon virus disease/Prevent` | Prevent | Repellent and checking for ticks. |
| `DISEASE/Bourbon virus disease/Treat` | Treat | No medicine kills it; care in hospital. |
| `DISEASE/Bourbon virus disease/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Bone Marrow. |

### Bunyamwera fever

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Bunyamwera fever/Discovered` | Discovered | First taken from mosquitoes near Bunyamwera, in Uganda, in 1943. |
| `DISEASE/Bunyamwera fever/Causes` | Causes | Fever, headache and aches; rarely, swelling of the brain. |
| `DISEASE/Bunyamwera fever/Found` | Found | Africa south of the Sahara; from mosquito bites. |
| `DISEASE/Bunyamwera fever/Prevent` | Prevent | Nets and repellent against mosquitoes. |
| `DISEASE/Bunyamwera fever/Treat` | Treat | Rest and fluids. |
| `DISEASE/Bunyamwera fever/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Brain. |

### Colorado tick fever

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Colorado tick fever/Discovered` | Discovered | Described in the Rocky Mountains of the United States in the 1930s. |
| `DISEASE/Colorado tick fever/Causes` | Causes | Fever that stops and comes back, with headache and aches; it hides inside red blood cells for weeks. |
| `DISEASE/Colorado tick fever/Found` | Found | The Rocky Mountains of North America; from wood tick bites. |
| `DISEASE/Colorado tick fever/Prevent` | Prevent | Repellent and checking for ticks; people who had it should not give blood for months. |
| `DISEASE/Colorado tick fever/Treat` | Treat | Rest and fluids. |
| `DISEASE/Colorado tick fever/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Bone Marrow, Brain. |

### Coxsackie B virus infection

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Coxsackie B virus infection/Discovered` | Discovered | Coxsackie viruses were found in 1948 in Coxsackie, a town in New York. |
| `DISEASE/Coxsackie B virus infection/Causes` | Causes | Fever and chest pain; it can inflame the heart muscle, and the coverings of the brain. |
| `DISEASE/Coxsackie B virus infection/Found` | Found | Everywhere; swallowed from hands and things soiled with faeces. |
| `DISEASE/Coxsackie B virus infection/Prevent` | Prevent | Washing hands. |
| `DISEASE/Coxsackie B virus infection/Treat` | Treat | Rest and care of the heart; no medicine kills the virus. |
| `DISEASE/Coxsackie B virus infection/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Heart, Brain. |

### Heartland virus disease

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Heartland virus disease/Discovered` | Discovered | Found in 2009 in two farmers from Missouri, in the United States. |
| `DISEASE/Heartland virus disease/Causes` | Causes | Fever, tiredness, and a fall in white blood cells and platelets. |
| `DISEASE/Heartland virus disease/Found` | Found | The middle and south east of the United States; from the bite of the lone star tick. |
| `DISEASE/Heartland virus disease/Prevent` | Prevent | Repellent and checking for ticks. |
| `DISEASE/Heartland virus disease/Treat` | Treat | No medicine kills it; care in hospital. |
| `DISEASE/Heartland virus disease/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Bone Marrow, Liver. |

### Herpes B virus encephalitis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Herpes B virus encephalitis/Discovered` | Discovered | Found in 1932 after a doctor died from a monkey bite; most macaque monkeys carry it without harm. |
| `DISEASE/Herpes B virus encephalitis/Causes` | Causes | Blisters where the monkey bit, then a swelling of the brain that is often deadly. |
| `DISEASE/Herpes B virus encephalitis/Found` | Found | Wherever people handle macaques, in laboratories, temples and parks. |
| `DISEASE/Herpes B virus encephalitis/Prevent` | Prevent | Not touching or feeding macaques, and washing any bite or scratch for 15 minutes at once. |
| `DISEASE/Herpes B virus encephalitis/Treat` | Treat | Antiviral medicines such as valacyclovir, started straight away. |
| `DISEASE/Herpes B virus encephalitis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Brain. |

### Human bocavirus infection

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Human bocavirus infection/Discovered` | Discovered | Found in 2005 in Sweden, in fluid from the airways of children. |
| `DISEASE/Human bocavirus infection/Causes` | Causes | Cough, wheezing and fever in young children. |
| `DISEASE/Human bocavirus infection/Found` | Found | Everywhere; from droplets in the air. |
| `DISEASE/Human bocavirus infection/Prevent` | Prevent | Washing hands and covering coughs. |
| `DISEASE/Human bocavirus infection/Treat` | Treat | Rest, fluids, and help with breathing if needed. |
| `DISEASE/Human bocavirus infection/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Lungs. |

### Louping ill

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Louping ill/Discovered` | Discovered | A disease of sheep in Scotland, named for the leaping walk it gives them. |
| `DISEASE/Louping ill/Causes` | Causes | In people, a flu-like illness and sometimes swelling of the brain. |
| `DISEASE/Louping ill/Found` | Found | Britain and Ireland; from the bites of sheep ticks. |
| `DISEASE/Louping ill/Prevent` | Prevent | Covering skin on moorland, and checking for ticks. |
| `DISEASE/Louping ill/Treat` | Treat | No medicine kills it; care in hospital. |
| `DISEASE/Louping ill/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Brain. |

### Murray Valley encephalitis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Murray Valley encephalitis/Discovered` | Discovered | Named after the Murray Valley in Australia, where outbreaks struck in the 1950s. |
| `DISEASE/Murray Valley encephalitis/Causes` | Causes | Usually nothing; in a few, a swelling of the brain that can kill or leave lasting harm. |
| `DISEASE/Murray Valley encephalitis/Found` | Found | Australia and New Guinea; from mosquito bites. |
| `DISEASE/Murray Valley encephalitis/Prevent` | Prevent | Nets and repellent against mosquitoes. |
| `DISEASE/Murray Valley encephalitis/Treat` | Treat | No medicine kills it; care in hospital. |
| `DISEASE/Murray Valley encephalitis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Brain. |

### Sapovirus diarrhoea

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Sapovirus diarrhoea/Discovered` | Discovered | Named after Sapporo, in Japan, where it caused an outbreak in a children's home in 1977; it had first been seen in the United Kingdom in 1976. |
| `DISEASE/Sapovirus diarrhoea/Causes` | Causes | Vomiting and watery diarrhoea for a few days. |
| `DISEASE/Sapovirus diarrhoea/Found` | Found | Everywhere; from hands and food soiled with faeces. |
| `DISEASE/Sapovirus diarrhoea/Prevent` | Prevent | Washing hands. |
| `DISEASE/Sapovirus diarrhoea/Treat` | Treat | Fluids, and oral rehydration salts. |
| `DISEASE/Sapovirus diarrhoea/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Gut. |

### Usutu virus infection

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Usutu virus infection/Discovered` | Discovered | Named after the Usutu River in southern Africa, where it was found in mosquitoes in 1959. |
| `DISEASE/Usutu virus infection/Causes` | Causes | Usually nothing; rarely, fever and a swelling of the brain. |
| `DISEASE/Usutu virus infection/Found` | Found | Africa and Europe, carried by birds; from mosquito bites. |
| `DISEASE/Usutu virus infection/Prevent` | Prevent | Nets and repellent against mosquitoes. |
| `DISEASE/Usutu virus infection/Treat` | Treat | No medicine kills it. |
| `DISEASE/Usutu virus infection/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Brain. |

### Venezuelan equine encephalitis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Venezuelan equine encephalitis/Discovered` | Discovered | Found in horses in Venezuela in 1938. |
| `DISEASE/Venezuelan equine encephalitis/Causes` | Causes | Fever, headache and aches; in some, especially children, a swelling of the brain. |
| `DISEASE/Venezuelan equine encephalitis/Found` | Found | Central and South America; from mosquito bites. |
| `DISEASE/Venezuelan equine encephalitis/Prevent` | Prevent | Nets and repellent, and vaccinating horses. |
| `DISEASE/Venezuelan equine encephalitis/Treat` | Treat | No medicine kills it; care in hospital. |
| `DISEASE/Venezuelan equine encephalitis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Brain. |

### Western equine encephalitis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Western equine encephalitis/Discovered` | Discovered | Taken from the brain of a horse in California in 1930. |
| `DISEASE/Western equine encephalitis/Causes` | Causes | Fever and headache; in young children, a swelling of the brain that can leave lasting harm. |
| `DISEASE/Western equine encephalitis/Found` | Found | The Americas, carried by birds; from mosquito bites. |
| `DISEASE/Western equine encephalitis/Prevent` | Prevent | Nets and repellent against mosquitoes. |
| `DISEASE/Western equine encephalitis/Treat` | Treat | No medicine kills it; care in hospital. |
| `DISEASE/Western equine encephalitis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Brain. |

### Alveolar echinococcosis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Alveolar echinococcosis/Discovered` | Discovered | Its tapeworm, Echinococcus multilocularis, lives in foxes and passes its eggs in their droppings. |
| `DISEASE/Alveolar echinococcosis/Causes` | Causes | A growth of tiny cysts in the liver that spreads like a tumour over many years. |
| `DISEASE/Alveolar echinococcosis/Found` | Found | The northern half of the world; from eggs on hands, berries or vegetables soiled by foxes or dogs. |
| `DISEASE/Alveolar echinococcosis/Prevent` | Prevent | Washing hands and wild food, and deworming dogs. |
| `DISEASE/Alveolar echinococcosis/Treat` | Treat | Surgery to remove it, and the medicine albendazole for years. |
| `DISEASE/Alveolar echinococcosis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Liver. |

### Coenurosis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Coenurosis/Discovered` | Discovered | Its tapeworm, Taenia multiceps, lives in dogs; its larvae usually grow in the brains of sheep. |
| `DISEASE/Coenurosis/Causes` | Causes | A cyst in the brain or the eye, which presses on it. |
| `DISEASE/Coenurosis/Found` | Found | Sheep-farming places of Africa, Europe and South America; from eggs in dog droppings. |
| `DISEASE/Coenurosis/Prevent` | Prevent | Washing hands, and deworming dogs. |
| `DISEASE/Coenurosis/Treat` | Treat | Surgery to remove the cyst. |
| `DISEASE/Coenurosis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Brain, Eyes. |

### Dirofilariasis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Dirofilariasis/Discovered` | Discovered | The dog heartworm and its cousins; they usually live in dogs. |
| `DISEASE/Dirofilariasis/Causes` | Causes | A worm that cannot grow up in people: a lump under the skin or near the eye, or a small spot on the lung. |
| `DISEASE/Dirofilariasis/Found` | Found | Worldwide, India among them; from mosquitoes that have fed on infected dogs. |
| `DISEASE/Dirofilariasis/Prevent` | Prevent | Nets and repellent, and treating dogs. |
| `DISEASE/Dirofilariasis/Treat` | Treat | Removing the worm by surgery. |
| `DISEASE/Dirofilariasis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Lungs, Skin, Eyes. |

### Giant kidney worm infection

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Giant kidney worm infection/Discovered` | Discovered | Dioctophyme renale is the largest roundworm that infects mammals; females can be a metre long. |
| `DISEASE/Giant kidney worm infection/Causes` | Causes | The worm grows inside a kidney, usually the right one, and slowly destroys it. |
| `DISEASE/Giant kidney worm infection/Found` | Found | Worldwide, but rare; from eating raw fish or frogs. |
| `DISEASE/Giant kidney worm infection/Prevent` | Prevent | Eating fish and frogs well cooked. |
| `DISEASE/Giant kidney worm infection/Treat` | Treat | Surgery to remove the worm. |
| `DISEASE/Giant kidney worm infection/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Kidneys. |

### Hepatic capillariasis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Hepatic capillariasis/Discovered` | Discovered | Its worm, Calodium hepaticum, lives in the livers of rats. |
| `DISEASE/Hepatic capillariasis/Causes` | Causes | Fever and a large, sore liver, where the worms lay their eggs. |
| `DISEASE/Hepatic capillariasis/Found` | Found | Worldwide; from swallowing eggs in soil soiled by dead rats. |
| `DISEASE/Hepatic capillariasis/Prevent` | Prevent | Washing hands and food after touching soil. |
| `DISEASE/Hepatic capillariasis/Treat` | Treat | The medicine albendazole. |
| `DISEASE/Hepatic capillariasis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Liver. |

### Lancet liver fluke

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Lancet liver fluke/Discovered` | Discovered | Dicrocoelium dendriticum passes through snails and then ants, which it makes climb to the tips of grass to be eaten by sheep. |
| `DISEASE/Lancet liver fluke/Causes` | Causes | Usually nothing; sometimes pain under the ribs and upset stomach. |
| `DISEASE/Lancet liver fluke/Found` | Found | Europe, Asia and Africa; from swallowing infected ants by accident. |
| `DISEASE/Lancet liver fluke/Prevent` | Prevent | Washing herbs and vegetables picked in fields. |
| `DISEASE/Lancet liver fluke/Treat` | Treat | The medicine praziquantel. |
| `DISEASE/Lancet liver fluke/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Liver. |

### Opisthorchiasis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Opisthorchiasis/Discovered` | Discovered | Opisthorchis viverrini is one of only a few worms known to cause cancer. |
| `DISEASE/Opisthorchiasis/Causes` | Causes | Years of flukes in the bile ducts of the liver, which can lead to a cancer of those ducts. |
| `DISEASE/Opisthorchiasis/Found` | Found | Thailand, Laos, Cambodia and Vietnam; from eating raw or fermented freshwater fish. |
| `DISEASE/Opisthorchiasis/Prevent` | Prevent | Eating fish well cooked. |
| `DISEASE/Opisthorchiasis/Treat` | Treat | The medicine praziquantel. |
| `DISEASE/Opisthorchiasis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Liver. |

### Stenotrophomonas infection

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Stenotrophomonas infection/Discovered` | Discovered | Stenotrophomonas maltophilia lives in water and damp places, and is born resisting many antibiotics. |
| `DISEASE/Stenotrophomonas infection/Causes` | Causes | Pneumonia and infections of the blood in people in intensive care. |
| `DISEASE/Stenotrophomonas infection/Found` | Found | Hospitals everywhere; from water, tubes and breathing machines. |
| `DISEASE/Stenotrophomonas infection/Prevent` | Prevent | Clean equipment and hands. |
| `DISEASE/Stenotrophomonas infection/Treat` | Treat | The antibiotic cotrimoxazole. |
| `DISEASE/Stenotrophomonas infection/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Lungs. |

### Serratia infection

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Serratia infection/Discovered` | Discovered | Serratia marcescens often grows red; it was once thought harmless, and used to trace how air moves. |
| `DISEASE/Serratia infection/Causes` | Causes | Infections of the lungs, the urine and the blood in hospital. |
| `DISEASE/Serratia infection/Found` | Found | Hospitals everywhere; from catheters, drips and damp surfaces. |
| `DISEASE/Serratia infection/Prevent` | Prevent | Clean hands and equipment. |
| `DISEASE/Serratia infection/Treat` | Treat | Antibiotics chosen with care, because it resists many. |
| `DISEASE/Serratia infection/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Lungs, Urinary and reproductive tract. |

### Enterobacter infection

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Enterobacter infection/Discovered` | Discovered | Enterobacter bacteria live in the gut, in soil and in water. |
| `DISEASE/Enterobacter infection/Causes` | Causes | Infections of the lungs, the urine and the blood in hospital. |
| `DISEASE/Enterobacter infection/Found` | Found | Hospitals everywhere; from tubes and catheters. |
| `DISEASE/Enterobacter infection/Prevent` | Prevent | Clean hands and equipment. |
| `DISEASE/Enterobacter infection/Treat` | Treat | Antibiotics chosen with care, because it can resist many. |
| `DISEASE/Enterobacter infection/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Lungs, Urinary and reproductive tract. |

### Burkholderia cepacia infection

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Burkholderia cepacia infection/Discovered` | Discovered | First described in 1950 as a cause of rotting onions. |
| `DISEASE/Burkholderia cepacia infection/Causes` | Causes | A lung infection that can quickly get worse in people with cystic fibrosis. |
| `DISEASE/Burkholderia cepacia infection/Found` | Found | Everywhere; from damp places and from other people with cystic fibrosis. |
| `DISEASE/Burkholderia cepacia infection/Prevent` | Prevent | People with cystic fibrosis keeping apart from each other. |
| `DISEASE/Burkholderia cepacia infection/Treat` | Treat | Several antibiotics together; it resists many. |
| `DISEASE/Burkholderia cepacia infection/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Lungs. |

### Rhodococcus equi pneumonia

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Rhodococcus equi pneumonia/Discovered` | Discovered | A soil bacterium that causes pneumonia in foals. |
| `DISEASE/Rhodococcus equi pneumonia/Causes` | Causes | A slow pneumonia with holes in the lung, in people with very weak defences. |
| `DISEASE/Rhodococcus equi pneumonia/Found` | Found | Worldwide, near horses and farm soil; breathed in. |
| `DISEASE/Rhodococcus equi pneumonia/Prevent` | Prevent | Treating HIV early. |
| `DISEASE/Rhodococcus equi pneumonia/Treat` | Treat | Several antibiotics for months. |
| `DISEASE/Rhodococcus equi pneumonia/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Lungs. |

### Corynebacterium jeikeium line infection

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Corynebacterium jeikeium line infection/Discovered` | Discovered | A cousin of the diphtheria bacterium that lives on everyone's skin. |
| `DISEASE/Corynebacterium jeikeium line infection/Causes` | Causes | An infection of the blood, and sometimes of the heart's valves, from a tube left in a vein. |
| `DISEASE/Corynebacterium jeikeium line infection/Found` | Found | Hospitals everywhere; in people with long-term drips and very few neutrophils. |
| `DISEASE/Corynebacterium jeikeium line infection/Prevent` | Prevent | Careful care of lines in veins. |
| `DISEASE/Corynebacterium jeikeium line infection/Treat` | Treat | The antibiotic vancomycin, and taking the line out. |
| `DISEASE/Corynebacterium jeikeium line infection/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Heart. |

### Scedosporiosis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Scedosporiosis/Discovered` | Discovered | Scedosporium moulds live in polluted water and soil. |
| `DISEASE/Scedosporiosis/Causes` | Causes | In a body with weak defences, infections of the lungs, the skin and the brain; after near-drowning, of the brain. |
| `DISEASE/Scedosporiosis/Found` | Found | Everywhere; breathed in, or through wounds. |
| `DISEASE/Scedosporiosis/Prevent` | Prevent | Protecting patients with weak defences from dust and soil. |
| `DISEASE/Scedosporiosis/Treat` | Treat | Antifungal medicines such as voriconazole, and surgery. |
| `DISEASE/Scedosporiosis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Lungs, Brain, Skin. |

### Trichosporonosis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Trichosporonosis/Discovered` | Discovered | Trichosporon yeasts also cause white piedra, soft white lumps on hair. |
| `DISEASE/Trichosporonosis/Causes` | Causes | In a body with very few neutrophils, an infection of the blood that spreads to the skin and kidneys. |
| `DISEASE/Trichosporonosis/Found` | Found | Everywhere; from tubes in veins. |
| `DISEASE/Trichosporonosis/Prevent` | Prevent | Careful care of lines in veins. |
| `DISEASE/Trichosporonosis/Treat` | Treat | Antifungal medicines such as voriconazole. |
| `DISEASE/Trichosporonosis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Skin, Kidneys. |

### Emergomycosis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Emergomycosis/Discovered` | Discovered | Emergomyces africanus was named in 2017, after it was found making people with HIV ill in South Africa. |
| `DISEASE/Emergomycosis/Causes` | Causes | Spots and sores across the skin, and pneumonia, in people with advanced HIV. |
| `DISEASE/Emergomycosis/Found` | Found | South Africa; breathed in from soil. |
| `DISEASE/Emergomycosis/Prevent` | Prevent | Treating HIV early. |
| `DISEASE/Emergomycosis/Treat` | Treat | The antifungal amphotericin B, then itraconazole. |
| `DISEASE/Emergomycosis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Lungs, Skin. |

### Mycobacterium kansasii lung disease

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Mycobacterium kansasii lung disease/Discovered` | Discovered | A cousin of the tuberculosis bacterium, found in tap water. |
| `DISEASE/Mycobacterium kansasii lung disease/Causes` | Causes | A lung disease much like tuberculosis, in people with damaged lungs or weak defences; it does not pass between people. |
| `DISEASE/Mycobacterium kansasii lung disease/Found` | Found | Everywhere; breathed in from water. |
| `DISEASE/Mycobacterium kansasii lung disease/Prevent` | Prevent | Treating HIV early, and caring for damaged lungs. |
| `DISEASE/Mycobacterium kansasii lung disease/Treat` | Treat | Several antibiotics together for a year or more. |
| `DISEASE/Mycobacterium kansasii lung disease/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Lungs. |

### Tooth decay

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Tooth decay/Discovered` | Discovered | In 1890 Willoughby Miller showed that bacteria in the mouth turn sugar into acid, and the acid dissolves the teeth. |
| `DISEASE/Tooth decay/Causes` | Causes | Holes in the teeth, then toothache; left alone, an abscess in the jaw. |
| `DISEASE/Tooth decay/Found` | Found | Everywhere; Streptococcus mutans passes from mouth to mouth, often from a parent to a baby. |
| `DISEASE/Tooth decay/Prevent` | Prevent | Brushing twice a day with fluoride toothpaste, and less sugar between meals. |
| `DISEASE/Tooth decay/Treat` | Treat | A dentist removes the decay and fills the hole. |
| `DISEASE/Tooth decay/Fact` | Card fact | Tooth decay is the most common disease in the world: about two billion people have it in their adult teeth. |
| `DISEASE/Tooth decay/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Mouth and teeth. |

### Gum disease

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Gum disease/Discovered` | Discovered | Porphyromonas gingivalis, one of the bacteria behind it, was given its name in 1988; it cuts up complement, one of the body's alarms. |
| `DISEASE/Gum disease/Causes` | Causes | Red, swollen gums that bleed; over years the bone that holds the teeth wears away and the teeth loosen. |
| `DISEASE/Gum disease/Found` | Found | Everywhere; more than a billion people have it badly. |
| `DISEASE/Gum disease/Prevent` | Prevent | Brushing and cleaning between the teeth, and not smoking. |
| `DISEASE/Gum disease/Treat` | Treat | A dentist cleans the teeth below the gum line; sometimes antibiotics. |
| `DISEASE/Gum disease/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Mouth and teeth. |

### Trench mouth

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Trench mouth/Discovered` | Discovered | It is also called Vincent's disease, after Henri Vincent, who described it in the 1890s, and it was common among soldiers in the trenches of the First World War. |
| `DISEASE/Trench mouth/Causes` | Causes | Painful, bleeding gums with grey ulcers and bad breath, coming on in days. |
| `DISEASE/Trench mouth/Found` | Found | In people who are run down, stressed, smoking or poorly fed. |
| `DISEASE/Trench mouth/Prevent` | Prevent | Looking after the teeth and gums, and eating well. |
| `DISEASE/Trench mouth/Treat` | Treat | A dentist cleans the gums; the antibiotic metronidazole and a mouthwash. |
| `DISEASE/Trench mouth/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Mouth and teeth. |

### Oral thrush

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Oral thrush/Discovered` | Discovered | It is caused by Candida albicans, a yeast that lives harmlessly in most mouths until it gets the chance to grow. |
| `DISEASE/Oral thrush/Causes` | Causes | White patches on the tongue and inside the cheeks that leave red, sore skin when wiped. |
| `DISEASE/Oral thrush/Found` | Found | Babies, people with dentures, people using asthma inhalers, and anyone whose immune system is weak. |
| `DISEASE/Oral thrush/Prevent` | Prevent | Rinsing the mouth after using an inhaler, and cleaning dentures. |
| `DISEASE/Oral thrush/Treat` | Treat | Antifungal drops or gel such as nystatin or miconazole. |
| `DISEASE/Oral thrush/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Mouth and teeth. |

### Actinomycosis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Actinomycosis/Discovered` | Discovered | James Israel described it in people in 1878, and the bacterium Actinomyces israelii is named after him. |
| `DISEASE/Actinomycosis/Causes` | Causes | A hard lump in the jaw that grows slowly and opens through the skin, draining yellow grains. |
| `DISEASE/Actinomycosis/Found` | Found | Everywhere, but rare; the bacteria live in the mouth and get in after a tooth is pulled or the jaw is hurt. |
| `DISEASE/Actinomycosis/Prevent` | Prevent | Good care of the teeth and gums. |
| `DISEASE/Actinomycosis/Treat` | Treat | Penicillin for months, and sometimes surgery to drain it. |
| `DISEASE/Actinomycosis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Mouth and teeth, Lungs. |

### Noma

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Noma/Discovered` | Discovered | In 2023 the World Health Organization added noma to its list of neglected tropical diseases. |
| `DISEASE/Noma/Causes` | Causes | A sore on the gum that within days destroys the soft tissue and bone of the face. |
| `DISEASE/Noma/Found` | Found | Young children in the poorest places, mostly in Africa, after measles or when they are badly fed. |
| `DISEASE/Noma/Prevent` | Prevent | Good food, clean water, care of the mouth, and the measles vaccine. |
| `DISEASE/Noma/Treat` | Treat | Antibiotics and food given early save most children; later, surgery rebuilds the face. |
| `DISEASE/Noma/Fact` | Card fact | Without treatment, up to nine children in ten with noma die. |
| `DISEASE/Noma/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Mouth and teeth. |

### Middle ear infection

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Middle ear infection/Discovered` | Discovered | It is most often caused by Streptococcus pneumoniae and Haemophilus influenzae, which climb up from the back of the nose. |
| `DISEASE/Middle ear infection/Causes` | Causes | Earache, fever and a red, bulging eardrum; sometimes the eardrum bursts and pus runs out. |
| `DISEASE/Middle ear infection/Found` | Found | Everywhere; most children have at least one before the age of three, often after a cold. |
| `DISEASE/Middle ear infection/Prevent` | Prevent | The pneumococcal vaccine, and keeping babies away from tobacco smoke. |
| `DISEASE/Middle ear infection/Treat` | Treat | Pain relief; antibiotics such as amoxicillin when it does not settle. |
| `DISEASE/Middle ear infection/Fact` | Card fact | A child's Eustachian tube, which joins the throat to the middle ear, is short and flat, so germs from a cold get up it easily. |
| `DISEASE/Middle ear infection/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Ears. |

### Outer ear infection

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Outer ear infection/Discovered` | Discovered | It is also called swimmer's ear, and is most often caused by Pseudomonas aeruginosa, a bacterium that thrives in water. |
| `DISEASE/Outer ear infection/Causes` | Causes | An itchy, painful, swollen ear canal that hurts when the ear is pulled. |
| `DISEASE/Outer ear infection/Found` | Found | Everywhere, mostly in swimmers and in hot, damp weather. |
| `DISEASE/Outer ear infection/Prevent` | Prevent | Drying the ears after swimming, and not poking things into them. |
| `DISEASE/Outer ear infection/Treat` | Treat | Antibiotic ear drops. |
| `DISEASE/Outer ear infection/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Ears. |

### Mastoiditis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Mastoiditis/Discovered` | Discovered | Before antibiotics it often killed children, and the operation for it was one of the commonest operations there was. |
| `DISEASE/Mastoiditis/Causes` | Causes | Swelling, redness and pain behind the ear, which is pushed forward, with fever. |
| `DISEASE/Mastoiditis/Found` | Found | After a middle ear infection that is not treated, when it spreads into the bone behind the ear. |
| `DISEASE/Mastoiditis/Prevent` | Prevent | Treating middle ear infections properly. |
| `DISEASE/Mastoiditis/Treat` | Treat | Antibiotics into a vein, and sometimes an operation to drain the bone. |
| `DISEASE/Mastoiditis/Fact` | Card fact | From the bone behind the ear an infection can reach the brain, which is why mastoiditis is an emergency. |
| `DISEASE/Mastoiditis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Ears. |

### Otomycosis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Otomycosis/Discovered` | Discovered | It is caused mostly by the mould Aspergillus niger, and sometimes by Candida. |
| `DISEASE/Otomycosis/Causes` | Causes | Itching, a blocked ear, and black, white or grey fuzz in the ear canal. |
| `DISEASE/Otomycosis/Found` | Found | Hot, damp places, and people who use antibiotic ear drops for a long time. |
| `DISEASE/Otomycosis/Prevent` | Prevent | Keeping the ears dry. |
| `DISEASE/Otomycosis/Treat` | Treat | Cleaning out the ear, and antifungal drops. |
| `DISEASE/Otomycosis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Ears. |

### Head lice

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Head lice/Discovered` | Discovered | Lice have been found in the hair of mummies from ancient Egypt and Peru. |
| `DISEASE/Head lice/Causes` | Causes | An itchy scalp, with lice and their eggs, called nits, stuck to the hair. |
| `DISEASE/Head lice/Found` | Found | Everywhere, mostly in schoolchildren; from head to head contact. |
| `DISEASE/Head lice/Prevent` | Prevent | Not sharing combs and hats, and checking children's hair. |
| `DISEASE/Head lice/Treat` | Treat | Combing out with a fine comb, and lotions that kill lice. Coating and striking it is a simplification of this game: in life the body reacts to its bites, but does not kill it that way. |
| `DISEASE/Head lice/Fact` | Card fact | Head lice carry no disease: they are a nuisance, not a danger. |
| `DISEASE/Head lice/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Skin. |

### Body lice

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Body lice/Discovered` | Discovered | In 1909 Charles Nicolle showed that body lice spread epidemic typhus, and he was given the Nobel Prize for it in 1928. |
| `DISEASE/Body lice/Causes` | Causes | Itching and scratched skin; the lice live in the seams of clothes and come out to feed. |
| `DISEASE/Body lice/Found` | Found | Wherever people cannot wash or change their clothes: in war, in refugee camps, and among people without a home. |
| `DISEASE/Body lice/Prevent` | Prevent | Washing the body, clothes and bedding often, in hot water. |
| `DISEASE/Body lice/Treat` | Treat | Washing everything in hot water; off the body, the lice die within days. Coating and striking it is a simplification of this game: in life the body reacts to its bites, but does not kill it that way. |
| `DISEASE/Body lice/Fact` | Card fact | Traces of diseases that body lice carry have been found in the remains of Napoleon's soldiers who died in the retreat from Moscow in 1812. |
| `DISEASE/Body lice/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Skin. |

### Rat fleas

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Rat fleas/Discovered` | Discovered | In 1898 Paul-Louis Simond showed that rat fleas carry plague from rats to people. |
| `DISEASE/Rat fleas/Causes` | Causes | Small, itchy red bites, often round the ankles. |
| `DISEASE/Rat fleas/Found` | Found | Wherever rats live close to people; the fleas jump to people when their rats die. |
| `DISEASE/Rat fleas/Prevent` | Prevent | Keeping rats away from homes and food stores. |
| `DISEASE/Rat fleas/Treat` | Treat | Treating the bites, and getting rid of the rats and their fleas together. Coating and striking it is a simplification of this game: in life the body reacts to its bites, but does not kill it that way. |
| `DISEASE/Rat fleas/Fact` | Card fact | Rat fleas carry plague, which killed about a third or more of the people of Europe in the Black Death. Scientists still debate how much of it was spread by rats' fleas, and how much by people's own fleas and lice. |
| `DISEASE/Rat fleas/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Skin. |

### Tungiasis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Tungiasis/Discovered` | Discovered | It is caused by the sand flea Tunga penetrans, the smallest flea known, which burrows into the skin. |
| `DISEASE/Tungiasis/Causes` | Causes | Itchy, painful white lumps with a black dot in the middle, mostly on the toes and feet. |
| `DISEASE/Tungiasis/Found` | Found | Sandy ground in poor communities of South America, Africa and the Caribbean; from walking barefoot. |
| `DISEASE/Tungiasis/Prevent` | Prevent | Wearing shoes, and floors of cement in homes. |
| `DISEASE/Tungiasis/Treat` | Treat | Taking the flea out carefully, and keeping the wound clean. Coating and striking it is a simplification of this game: in life the body reacts to its bites, but does not kill it that way. |
| `DISEASE/Tungiasis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Skin. |

### Vesicular stomatitis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Vesicular stomatitis/Discovered` | Discovered | Its virus is a cousin of the rabies virus and mostly infects cattle, horses and pigs; people catch it from sick animals or in the laboratory. |
| `DISEASE/Vesicular stomatitis/Causes` | Causes | A fever like flu, sometimes with small blisters in the mouth. |
| `DISEASE/Vesicular stomatitis/Found` | Found | The Americas; in farmers, vets and laboratory workers. |
| `DISEASE/Vesicular stomatitis/Prevent` | Prevent | Gloves when handling sick animals. |
| `DISEASE/Vesicular stomatitis/Treat` | Treat | No medicine is needed; it gets better by itself in about a week. |
| `DISEASE/Vesicular stomatitis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Mouth and teeth, Skin. |

### Gongylonemiasis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Gongylonemiasis/Discovered` | Discovered | Gongylonema pulchrum is a thin worm whose young live in beetles and cockroaches; a person is infected by swallowing one by accident. |
| `DISEASE/Gongylonemiasis/Causes` | Causes | A worm that can be felt moving under the lining of the lips, cheeks or gums. |
| `DISEASE/Gongylonemiasis/Found` | Found | Worldwide, but very rare: only a few dozen people are known to have had it. |
| `DISEASE/Gongylonemiasis/Prevent` | Prevent | Washing vegetables and drinking clean water. |
| `DISEASE/Gongylonemiasis/Treat` | Treat | The worm is pulled out of the mouth. |
| `DISEASE/Gongylonemiasis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Mouth and teeth. |

### Lemierre syndrome

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Lemierre syndrome/Discovered` | Discovered | André Lemierre described it in 1936: a sore throat after which a vein in the neck clots, and pieces of the infected clot travel to the lungs. |
| `DISEASE/Lemierre syndrome/Causes` | Causes | A sore throat that seems to get better, then a high fever, a painful swollen neck and pain in the chest. |
| `DISEASE/Lemierre syndrome/Found` | Found | Mostly healthy teenagers and young adults; Fusobacterium necrophorum lives in the throat. |
| `DISEASE/Lemierre syndrome/Prevent` | Prevent | There is no vaccine; a sore throat that gets worse, not better, needs a doctor. |
| `DISEASE/Lemierre syndrome/Treat` | Treat | Antibiotics for weeks, given into a vein. |
| `DISEASE/Lemierre syndrome/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Lungs. |

### Strep anginosus abscess

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Strep anginosus abscess/Discovered` | Discovered | The Streptococcus anginosus group live harmlessly in the mouth and gut, but more than other streptococci they make abscesses, pockets of pus, once they reach the blood. |
| `DISEASE/Strep anginosus abscess/Causes` | Causes | A fever with an abscess in the brain, the liver or the chest, wherever the bacteria settle. |
| `DISEASE/Strep anginosus abscess/Found` | Found | Worldwide; often after dental work, or in people with diabetes. |
| `DISEASE/Strep anginosus abscess/Prevent` | Prevent | Good care of the teeth and gums. |
| `DISEASE/Strep anginosus abscess/Treat` | Treat | Antibiotics, and draining the abscess. |
| `DISEASE/Strep anginosus abscess/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Brain, Liver, Lungs. |

### Brazilian purpuric fever

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Brazilian purpuric fever/Discovered` | Discovered | It was first seen in 1984 in the town of Promissão in Brazil: children who had had pink eye fell ill with a blood infection a week or two later. |
| `DISEASE/Brazilian purpuric fever/Causes` | Causes | Pink eye, then a sudden high fever, purple spots on the skin, and shock. |
| `DISEASE/Brazilian purpuric fever/Found` | Found | Brazil, and once in Australia; in young children. |
| `DISEASE/Brazilian purpuric fever/Prevent` | Prevent | Treating pink eye with antibiotics, and keeping flies away from children's eyes. |
| `DISEASE/Brazilian purpuric fever/Treat` | Treat | Antibiotics, given quickly. |
| `DISEASE/Brazilian purpuric fever/Fact` | Card fact | About seven in ten of the children who caught it died. |
| `DISEASE/Brazilian purpuric fever/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Eyes, Skin, Kidneys. |

### Microsporidial keratitis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Microsporidial keratitis/Discovered` | Discovered | Microsporidia are tiny fungi that can only live inside cells; some kinds infect the clear front of the eye. |
| `DISEASE/Microsporidial keratitis/Causes` | Causes | A red, gritty, painful eye with blurred sight. |
| `DISEASE/Microsporidial keratitis/Found` | Found | Worldwide; often after muddy water splashes the eye, and in people who wear contact lenses. |
| `DISEASE/Microsporidial keratitis/Prevent` | Prevent | Protecting the eyes from muddy water, and keeping contact lenses clean. |
| `DISEASE/Microsporidial keratitis/Treat` | Treat | Eye drops; sometimes the surface of the eye is gently scraped. |
| `DISEASE/Microsporidial keratitis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Eyes. |

### Thelaziasis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Thelaziasis/Discovered` | Discovered | Thelazia callipaeda is left on the eye by fruit flies that feed on tears; it mostly infects dogs, cats and foxes. |
| `DISEASE/Thelaziasis/Causes` | Causes | A watery, itchy eye that feels as if something is in it, because a thin worm is moving across it. |
| `DISEASE/Thelaziasis/Found` | Found | Asia and Europe; most often in children and older people in the countryside. |
| `DISEASE/Thelaziasis/Prevent` | Prevent | Keeping flies away from the eyes, and treating pet dogs. |
| `DISEASE/Thelaziasis/Treat` | Treat | The worms are lifted off the eye with tweezers. |
| `DISEASE/Thelaziasis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Eyes. |

### Toxocariasis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Toxocariasis/Discovered` | Discovered | Toxocara canis and Toxocara cati are roundworms of dogs and cats; their eggs are passed in the animals' droppings and become infective in soil after a few weeks. |
| `DISEASE/Toxocariasis/Causes` | Causes | Often nothing; larvae wandering through the body can cause fever and a swollen liver, and one in an eye can damage sight. |
| `DISEASE/Toxocariasis/Found` | Found | Worldwide, mostly in young children who play in soil or sandpits. |
| `DISEASE/Toxocariasis/Prevent` | Prevent | Deworming pets, washing hands after playing outside, and covering sandpits. |
| `DISEASE/Toxocariasis/Treat` | Treat | The medicine albendazole; disease of the eye may need steroid drops or surgery. |
| `DISEASE/Toxocariasis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Eyes, Liver, Brain. |

### Newcastle disease conjunctivitis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Newcastle disease conjunctivitis/Discovered` | Discovered | Newcastle disease virus kills poultry; poultry workers and the people who vaccinate birds sometimes get it in their eyes. |
| `DISEASE/Newcastle disease conjunctivitis/Causes` | Causes | A red, sore, watery eye that clears in a few days. |
| `DISEASE/Newcastle disease conjunctivitis/Found` | Found | Worldwide; in poultry workers. |
| `DISEASE/Newcastle disease conjunctivitis/Prevent` | Prevent | Goggles when handling sick birds or the live vaccine. |
| `DISEASE/Newcastle disease conjunctivitis/Treat` | Treat | None is needed. |
| `DISEASE/Newcastle disease conjunctivitis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Eyes. |

### Dermatophilosis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Dermatophilosis/Discovered` | Discovered | Dermatophilus congolensis mostly infects cattle, sheep and horses in wet weather; people catch it by handling them. |
| `DISEASE/Dermatophilosis/Causes` | Causes | Small pus-filled spots on the hands and arms that crust over. |
| `DISEASE/Dermatophilosis/Found` | Found | Wherever animals are farmed, more in the tropics. |
| `DISEASE/Dermatophilosis/Prevent` | Prevent | Gloves when handling animals with crusty skin. |
| `DISEASE/Dermatophilosis/Treat` | Treat | It usually heals by itself; antibiotics speed it up. |
| `DISEASE/Dermatophilosis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Skin. |

### Erythrasma

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Erythrasma/Discovered` | Discovered | Its bacterium, Corynebacterium minutissimum, makes a substance that glows coral red under ultraviolet light, which is how doctors tell erythrasma from a fungus. |
| `DISEASE/Erythrasma/Causes` | Causes | Pink or brown, scaly patches in the armpits, the groin or between the toes. |
| `DISEASE/Erythrasma/Found` | Found | Worldwide, more in hot, humid places and in people with diabetes. |
| `DISEASE/Erythrasma/Prevent` | Prevent | Keeping folds of skin clean and dry. |
| `DISEASE/Erythrasma/Treat` | Treat | An antibiotic cream, or the antibiotic erythromycin by mouth. |
| `DISEASE/Erythrasma/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Skin. |

### Pinta

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Pinta/Discovered` | Discovered | It is caused by Treponema carateum, a close cousin of the bacterium of syphilis, and it is the only one of them that harms only the skin. |
| `DISEASE/Pinta/Causes` | Causes | Scaly patches that change colour over years, from red or blue to white. |
| `DISEASE/Pinta/Found` | Found | Remote parts of Central and South America; it is now very rare. |
| `DISEASE/Pinta/Prevent` | Prevent | Finding and treating everyone who has it. |
| `DISEASE/Pinta/Treat` | Treat | One injection of penicillin. |
| `DISEASE/Pinta/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Skin. |

### Rickettsialpox

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Rickettsialpox/Discovered` | Discovered | It was found in 1946 in a block of flats in New York City, carried by mites that live on house mice. |
| `DISEASE/Rickettsialpox/Causes` | Causes | A dark scab where the mite bit, then a fever and a rash of small blisters. |
| `DISEASE/Rickettsialpox/Found` | Found | Cities in the United States, Ukraine, Korea and elsewhere, wherever house mice live near people. |
| `DISEASE/Rickettsialpox/Prevent` | Prevent | Keeping mice out of homes. |
| `DISEASE/Rickettsialpox/Treat` | Treat | The antibiotic doxycycline. |
| `DISEASE/Rickettsialpox/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Skin. |

### Black piedra

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Black piedra/Discovered` | Discovered | Its fungus, Piedraia hortae, grows hard, dark lumps on the hairs; piedra is the Spanish word for stone. |
| `DISEASE/Black piedra/Causes` | Causes | Gritty black lumps along the hairs of the scalp. |
| `DISEASE/Black piedra/Found` | Found | Hot, wet parts of South America, Africa and Asia. |
| `DISEASE/Black piedra/Prevent` | Prevent | Keeping hair clean and dry. |
| `DISEASE/Black piedra/Treat` | Treat | Cutting the hair, and an antifungal shampoo. |
| `DISEASE/Black piedra/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Skin. |

### Tinea nigra

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Tinea nigra/Discovered` | Discovered | Its fungus, Hortaea werneckii, lives in salty places such as beaches and seawater, and stains the skin it grows on. |
| `DISEASE/Tinea nigra/Causes` | Causes | A painless, flat brown or black patch on a palm or sole, often mistaken for a mole. |
| `DISEASE/Tinea nigra/Found` | Found | Hot places by the sea. |
| `DISEASE/Tinea nigra/Prevent` | Prevent | Wearing shoes on beaches. |
| `DISEASE/Tinea nigra/Treat` | Treat | An antifungal cream. |
| `DISEASE/Tinea nigra/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Skin. |

### Entomophthoromycosis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Entomophthoromycosis/Discovered` | Discovered | Its fungi, Basidiobolus and Conidiobolus, live in soil, rotting plants and insects; they get in through small cuts, or are breathed into the nose. |
| `DISEASE/Entomophthoromycosis/Causes` | Causes | A firm, painless swelling under the skin of a limb, or of the nose and face, that grows over months. |
| `DISEASE/Entomophthoromycosis/Found` | Found | Tropical Africa, Asia and South America. |
| `DISEASE/Entomophthoromycosis/Prevent` | Prevent | Protecting cuts. |
| `DISEASE/Entomophthoromycosis/Treat` | Treat | Antifungal medicines such as itraconazole, or potassium iodide. |
| `DISEASE/Entomophthoromycosis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Skin. |

### Lobomycosis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Lobomycosis/Discovered` | Discovered | Its fungus, now called Paracoccidioides lobogeorgii, has never been grown in a laboratory; a close cousin infects dolphins. |
| `DISEASE/Lobomycosis/Causes` | Causes | Smooth, hard lumps like scars on the ears, arms or legs, growing over years. |
| `DISEASE/Lobomycosis/Found` | Found | The Amazon basin. |
| `DISEASE/Lobomycosis/Prevent` | Prevent | Protecting cuts in the forest. |
| `DISEASE/Lobomycosis/Treat` | Treat | Cutting the lumps out. |
| `DISEASE/Lobomycosis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Skin. |

### Pityriasis versicolor

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Pityriasis versicolor/Discovered` | Discovered | It is caused by Malassezia, a yeast that lives on almost everyone's skin and only now and then grows too much. |
| `DISEASE/Pityriasis versicolor/Causes` | Causes | Patches of skin, often on the chest and back, that are paler or darker than the skin round them and a little scaly. |
| `DISEASE/Pityriasis versicolor/Found` | Found | Worldwide, most in hot, humid places and in teenagers and young adults. |
| `DISEASE/Pityriasis versicolor/Prevent` | Prevent | Keeping skin cool and dry. |
| `DISEASE/Pityriasis versicolor/Treat` | Treat | An antifungal shampoo or cream. |
| `DISEASE/Pityriasis versicolor/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Skin. |

### Mucocutaneous leishmaniasis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Mucocutaneous leishmaniasis/Discovered` | Discovered | Years after a skin sore of Leishmania braziliensis has healed, the parasite can come back in the nose and mouth. |
| `DISEASE/Mucocutaneous leishmaniasis/Causes` | Causes | Sores inside the nose and mouth that slowly destroy the soft tissue. |
| `DISEASE/Mucocutaneous leishmaniasis/Found` | Found | Central and South America; spread by sandflies. |
| `DISEASE/Mucocutaneous leishmaniasis/Prevent` | Prevent | Avoiding sandfly bites, and treating skin sores fully. |
| `DISEASE/Mucocutaneous leishmaniasis/Treat` | Treat | Medicines such as amphotericin B or miltefosine. |
| `DISEASE/Mucocutaneous leishmaniasis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Skin, Mouth and teeth. |

### Cowpox

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Cowpox/Discovered` | Discovered | In 1796 Edward Jenner used cowpox from a milkmaid's hand to protect a boy against smallpox. |
| `DISEASE/Cowpox/Causes` | Causes | A painful sore on the hand that turns black and heals slowly. |
| `DISEASE/Cowpox/Found` | Found | Europe and western Asia; today it is caught from cats and rodents more than from cows. |
| `DISEASE/Cowpox/Prevent` | Prevent | Washing hands after handling animals. |
| `DISEASE/Cowpox/Treat` | Treat | None is needed; it heals by itself in weeks. |
| `DISEASE/Cowpox/Fact` | Card fact | The word vaccine comes from vacca, Latin for cow, because the first vaccine was cowpox. |
| `DISEASE/Cowpox/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Skin. |

### Pseudocowpox

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Pseudocowpox/Discovered` | Discovered | Pseudocowpox virus lives on cows' udders and gives people the lumps called milker's nodules; it is a cousin of the virus of orf. |
| `DISEASE/Pseudocowpox/Causes` | Causes | One or a few firm, red-purple lumps on the fingers that heal by themselves. |
| `DISEASE/Pseudocowpox/Found` | Found | Worldwide, in people who milk cows. |
| `DISEASE/Pseudocowpox/Prevent` | Prevent | Gloves when milking. |
| `DISEASE/Pseudocowpox/Treat` | Treat | None is needed. |
| `DISEASE/Pseudocowpox/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Skin. |

### Tanapox

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Tanapox/Discovered` | Discovered | It was first seen in 1957 along the Tana River in Kenya; its virus lives in monkeys and is probably carried by biting insects. |
| `DISEASE/Tanapox/Causes` | Causes | A fever, then one or two large, firm lumps on the skin that heal over weeks. |
| `DISEASE/Tanapox/Found` | Found | Central and East Africa. |
| `DISEASE/Tanapox/Prevent` | Prevent | Avoiding insect bites. |
| `DISEASE/Tanapox/Treat` | Treat | None is needed. |
| `DISEASE/Tanapox/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Skin. |

### Vaccinia infection

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Vaccinia infection/Discovered` | Discovered | Vaccinia virus is the virus of the smallpox vaccine; nobody is sure where it came from, but it is not cowpox. |
| `DISEASE/Vaccinia infection/Causes` | Causes | A sore where the virus got in, with fever and swollen glands. |
| `DISEASE/Vaccinia infection/Found` | Found | People given the smallpox vaccine and those close to them; and dairy farmers in Brazil and India, who catch it from cows and buffaloes. |
| `DISEASE/Vaccinia infection/Prevent` | Prevent | Covering the place where the vaccine was given. |
| `DISEASE/Vaccinia infection/Treat` | Treat | It heals by itself; rarely an antiviral medicine is needed. |
| `DISEASE/Vaccinia infection/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Skin. |

### Gnathostomiasis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Gnathostomiasis/Discovered` | Discovered | Its larvae come from raw or undercooked freshwater fish, frogs, snakes and poultry, and wander under the skin for years. |
| `DISEASE/Gnathostomiasis/Causes` | Causes | Itchy, painful swellings that move from place to place under the skin; rarely the worm reaches the brain or an eye. |
| `DISEASE/Gnathostomiasis/Found` | Found | South-East Asia, especially Thailand, and Latin America. |
| `DISEASE/Gnathostomiasis/Prevent` | Prevent | Cooking fish thoroughly. |
| `DISEASE/Gnathostomiasis/Treat` | Treat | The medicines albendazole or ivermectin. |
| `DISEASE/Gnathostomiasis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Skin, Brain, Eyes. |

### Mansonellosis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Mansonellosis/Discovered` | Discovered | Mansonella worms are spread by tiny biting midges and blackflies; millions of people carry them. |
| `DISEASE/Mansonellosis/Causes` | Causes | Often nothing; sometimes itching, rashes, swellings and pain in the joints. |
| `DISEASE/Mansonellosis/Found` | Found | Africa, the Caribbean, and Central and South America. |
| `DISEASE/Mansonellosis/Prevent` | Prevent | Avoiding midge bites. |
| `DISEASE/Mansonellosis/Treat` | Treat | The antibiotic doxycycline, which kills bacteria the worms need to live. |
| `DISEASE/Mansonellosis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Skin. |

### Sparganosis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Sparganosis/Discovered` | Discovered | Its larvae, of the tapeworm Spirometra, come from water with tiny infected crustaceans in it, from raw frog or snake, or from raw frog flesh put on a wound or an eye as a remedy. |
| `DISEASE/Sparganosis/Causes` | Causes | A lump under the skin that slowly moves; rarely one in the brain or an eye. |
| `DISEASE/Sparganosis/Found` | Found | Mostly East and South-East Asia. |
| `DISEASE/Sparganosis/Prevent` | Prevent | Boiling drinking water, cooking meat, and never putting raw flesh on a wound. |
| `DISEASE/Sparganosis/Treat` | Treat | Surgery to take the worm out. |
| `DISEASE/Sparganosis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Skin, Brain, Eyes. |

### Cercarial dermatitis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Cercarial dermatitis/Discovered` | Discovered | It is also called swimmer's itch: the larvae of flukes of birds and snails burrow into a person's skin by mistake, and die there. |
| `DISEASE/Cercarial dermatitis/Causes` | Causes | An itchy rash of small red spots within hours of swimming in a lake. |
| `DISEASE/Cercarial dermatitis/Found` | Found | Lakes and shallow seas worldwide. |
| `DISEASE/Cercarial dermatitis/Prevent` | Prevent | Rubbing dry with a towel straight after swimming. |
| `DISEASE/Cercarial dermatitis/Treat` | Treat | A cream for the itch; it goes away by itself. |
| `DISEASE/Cercarial dermatitis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Skin. |

### B. cereus food poisoning

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/B. cereus food poisoning/Discovered` | Discovered | Bacillus cereus lives in soil and on rice; its spores survive cooking, and if cooked rice is left warm the bacteria grow and make a toxin that heating again does not destroy. |
| `DISEASE/B. cereus food poisoning/Causes` | Causes | Vomiting within a few hours of eating, or diarrhoea within a day. |
| `DISEASE/B. cereus food poisoning/Found` | Found | Worldwide. |
| `DISEASE/B. cereus food poisoning/Prevent` | Prevent | Eating rice soon after it is cooked, or cooling it quickly and keeping it cold. |
| `DISEASE/B. cereus food poisoning/Treat` | Treat | Drinking plenty; it passes within a day. |
| `DISEASE/B. cereus food poisoning/Fact` | Card fact | It is sometimes called fried rice syndrome. |
| `DISEASE/B. cereus food poisoning/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Gut. |

### Whipple disease

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Whipple disease/Discovered` | Discovered | George Whipple described it in 1907; its bacterium, Tropheryma whipplei, was first grown in a laboratory only in 2000. |
| `DISEASE/Whipple disease/Causes` | Causes | Pain in the joints for years, then diarrhoea and weight loss, and sometimes trouble with memory and sight. |
| `DISEASE/Whipple disease/Found` | Found | Worldwide, but rare; mostly in middle-aged men. |
| `DISEASE/Whipple disease/Prevent` | Prevent | No way to prevent it is known. |
| `DISEASE/Whipple disease/Treat` | Treat | Antibiotics for a year or more. |
| `DISEASE/Whipple disease/Fact` | Card fact | Whipple later won a Nobel Prize, for a treatment for anaemia. |
| `DISEASE/Whipple disease/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Gut, Heart, Brain. |

### Dientamoebiasis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Dientamoebiasis/Discovered` | Discovered | Dientamoeba fragilis was named an amoeba in 1918, but it is really a cousin of Trichomonas that has lost the whips it would swim with. |
| `DISEASE/Dientamoebiasis/Causes` | Causes | Stomach ache and diarrhoea that come and go. |
| `DISEASE/Dientamoebiasis/Found` | Found | Worldwide, often in children. |
| `DISEASE/Dientamoebiasis/Prevent` | Prevent | Washing hands. |
| `DISEASE/Dientamoebiasis/Treat` | Treat | Medicines such as metronidazole. |
| `DISEASE/Dientamoebiasis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Gut. |

### Sarcocystosis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Sarcocystosis/Discovered` | Discovered | Sarcocystis hominis and Sarcocystis suihominis come from raw beef and pork; they live their lives between people and cattle or pigs. |
| `DISEASE/Sarcocystosis/Causes` | Causes | Nausea, stomach ache and diarrhoea a few hours after eating raw meat. |
| `DISEASE/Sarcocystosis/Found` | Found | Worldwide, wherever raw meat is eaten. |
| `DISEASE/Sarcocystosis/Prevent` | Prevent | Cooking or freezing meat. |
| `DISEASE/Sarcocystosis/Treat` | Treat | None is needed. |
| `DISEASE/Sarcocystosis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Gut. |

### Intestinal capillariasis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Intestinal capillariasis/Discovered` | Discovered | Capillaria philippinensis was found in the Philippines in the 1960s; it comes from raw fish, and it can multiply inside the gut, so a few worms become thousands. |
| `DISEASE/Intestinal capillariasis/Causes` | Causes | Long-lasting watery diarrhoea and weight loss that, untreated, can kill. |
| `DISEASE/Intestinal capillariasis/Found` | Found | The Philippines, Thailand and Egypt. |
| `DISEASE/Intestinal capillariasis/Prevent` | Prevent | Cooking fish. |
| `DISEASE/Intestinal capillariasis/Treat` | Treat | The medicine albendazole. |
| `DISEASE/Intestinal capillariasis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Gut. |

### Oesophagostomiasis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Oesophagostomiasis/Discovered` | Discovered | Oesophagostomum is mostly a worm of monkeys, but in parts of northern Togo and Ghana it was once common in people. |
| `DISEASE/Oesophagostomiasis/Causes` | Causes | Lumps in the wall of the gut, and stomach pain. |
| `DISEASE/Oesophagostomiasis/Found` | Found | Northern Togo and Ghana. |
| `DISEASE/Oesophagostomiasis/Prevent` | Prevent | Clean water and toilets. |
| `DISEASE/Oesophagostomiasis/Treat` | Treat | The medicine albendazole, and sometimes surgery. |
| `DISEASE/Oesophagostomiasis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Gut. |

### Thorny-headed worm infection

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Thorny-headed worm infection/Discovered` | Discovered | Thorny-headed worms hook onto the gut wall with a spiny snout; people catch them by eating raw beetles, or by swallowing one by accident. |
| `DISEASE/Thorny-headed worm infection/Causes` | Causes | Stomach pain. |
| `DISEASE/Thorny-headed worm infection/Found` | Found | Rare; Thailand, China and elsewhere. |
| `DISEASE/Thorny-headed worm infection/Prevent` | Prevent | Not eating raw insects. |
| `DISEASE/Thorny-headed worm infection/Treat` | Treat | Medicines for worms, or surgery. |
| `DISEASE/Thorny-headed worm infection/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Gut. |

### Trichostrongyliasis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Trichostrongyliasis/Discovered` | Discovered | Trichostrongylus worms live in sheep, goats and cattle; people catch them from vegetables grown with animal dung. |
| `DISEASE/Trichostrongyliasis/Causes` | Causes | Usually nothing; sometimes stomach ache and diarrhoea. |
| `DISEASE/Trichostrongyliasis/Found` | Found | Asia, the Middle East and Africa. |
| `DISEASE/Trichostrongyliasis/Prevent` | Prevent | Washing vegetables well. |
| `DISEASE/Trichostrongyliasis/Treat` | Treat | The medicine albendazole. |
| `DISEASE/Trichostrongyliasis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Gut. |

### Mycoplasma hominis infection

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Mycoplasma hominis infection/Discovered` | Discovered | Mycoplasmas are among the smallest bacteria known, and have no cell wall, so penicillin cannot touch them. |
| `DISEASE/Mycoplasma hominis infection/Causes` | Causes | Inflammation of the womb or the kidneys, and fever after childbirth. |
| `DISEASE/Mycoplasma hominis infection/Found` | Found | Worldwide. |
| `DISEASE/Mycoplasma hominis infection/Prevent` | Prevent | Safer sex. |
| `DISEASE/Mycoplasma hominis infection/Treat` | Treat | Antibiotics such as doxycycline. |
| `DISEASE/Mycoplasma hominis infection/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Urinary and reproductive tract. |

### Ureaplasma infection

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Ureaplasma infection/Discovered` | Discovered | Ureaplasma is a mycoplasma that splits urea, the main chemical in urine. |
| `DISEASE/Ureaplasma infection/Causes` | Causes | Burning when passing urine; in babies born early, it can harm the lungs. |
| `DISEASE/Ureaplasma infection/Found` | Found | Worldwide; many adults carry it with no harm. |
| `DISEASE/Ureaplasma infection/Prevent` | Prevent | Safer sex. |
| `DISEASE/Ureaplasma infection/Treat` | Treat | Antibiotics. |
| `DISEASE/Ureaplasma infection/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Urinary and reproductive tract, Lungs. |

### Barmah Forest fever

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Barmah Forest fever/Discovered` | Discovered | It is named after the Barmah Forest in Victoria, Australia, where its virus was found in mosquitoes in 1974. |
| `DISEASE/Barmah Forest fever/Causes` | Causes | Fever, a rash, and painful joints that can last for months. |
| `DISEASE/Barmah Forest fever/Found` | Found | Australia. |
| `DISEASE/Barmah Forest fever/Prevent` | Prevent | Avoiding mosquito bites. |
| `DISEASE/Barmah Forest fever/Treat` | Treat | Rest and pain relief. |
| `DISEASE/Barmah Forest fever/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Bones and joints, Skin. |

### Sindbis fever

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Sindbis fever/Discovered` | Discovered | Its virus was found in 1952 near Sindbis, a village in Egypt; in Finland its disease is called Pogosta. |
| `DISEASE/Sindbis fever/Causes` | Causes | Fever, a rash and pain in the joints. |
| `DISEASE/Sindbis fever/Found` | Found | Africa, Europe, especially Finland and Sweden, Asia and Australia. |
| `DISEASE/Sindbis fever/Prevent` | Prevent | Avoiding mosquito bites. |
| `DISEASE/Sindbis fever/Treat` | Treat | Pain relief. |
| `DISEASE/Sindbis fever/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Bones and joints, Skin. |

### Onyong-nyong fever

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Onyong-nyong fever/Discovered` | Discovered | Its name is from a language of northern Uganda and means joint-breaker; from 1959 it spread through East Africa to about two million people. |
| `DISEASE/Onyong-nyong fever/Causes` | Causes | Fever, a rash, swollen glands and very painful joints. |
| `DISEASE/Onyong-nyong fever/Found` | Found | East Africa. |
| `DISEASE/Onyong-nyong fever/Prevent` | Prevent | Avoiding mosquito bites. |
| `DISEASE/Onyong-nyong fever/Treat` | Treat | Pain relief. |
| `DISEASE/Onyong-nyong fever/Fact` | Card fact | It is the only virus of its kind carried mainly by Anopheles, the mosquito that carries malaria. |
| `DISEASE/Onyong-nyong fever/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Bones and joints, Skin. |

### Kingella kingae infection

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Kingella kingae infection/Discovered` | Discovered | Kingella kingae lives in the throats of small children, and is now known to be the commonest cause of bone and joint infection before the age of four. |
| `DISEASE/Kingella kingae infection/Causes` | Causes | A limp, or a sore, swollen joint, with a mild fever. |
| `DISEASE/Kingella kingae infection/Found` | Found | Worldwide, in children under four, often after a cold or mouth ulcers. |
| `DISEASE/Kingella kingae infection/Prevent` | Prevent | No way to prevent it is known. |
| `DISEASE/Kingella kingae infection/Treat` | Treat | Antibiotics. |
| `DISEASE/Kingella kingae infection/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Bones and joints, Heart. |

### Trichinosis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Trichinosis/Discovered` | Discovered | Trichinella spiralis is a tiny roundworm caught by eating raw or undercooked pork or wild meat; its young travel in the blood and curl up inside muscle fibres. |
| `DISEASE/Trichinosis/Causes` | Causes | Diarrhoea at first, then fever, swelling round the eyes, and sore, aching muscles. |
| `DISEASE/Trichinosis/Found` | Found | Worldwide, wherever people eat undercooked pork, wild boar or bear meat. |
| `DISEASE/Trichinosis/Prevent` | Prevent | Cooking meat right through. |
| `DISEASE/Trichinosis/Treat` | Treat | Albendazole medicine kills the worms in the gut; medicine for the pain and swelling helps the muscles. |
| `DISEASE/Trichinosis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Muscles. |

### Tropical pyomyositis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Tropical pyomyositis/Discovered` | Discovered | An abscess deep inside a large muscle, usually made by Staphylococcus aureus; it was first described in the tropics, where it is still most common. |
| `DISEASE/Tropical pyomyositis/Causes` | Causes | A painful, hard, swollen muscle, often in the thigh, with a fever that grows over days. |
| `DISEASE/Tropical pyomyositis/Found` | Found | Hot countries, India among them; mostly children and young adults, sometimes after a small injury or hard exercise. |
| `DISEASE/Tropical pyomyositis/Prevent` | Prevent | There is no vaccine; a muscle that grows more painful and swollen with a fever needs a doctor. |
| `DISEASE/Tropical pyomyositis/Treat` | Treat | Antibiotics, and draining the pus. |
| `DISEASE/Tropical pyomyositis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Muscles. |

### Clostridium sordellii infection

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Clostridium sordellii infection/Discovered` | Discovered | Clostridium sordellii lives in soil and sometimes in the gut; in a wound it makes toxins that kill tissue and make blood vessels leak. |
| `DISEASE/Clostridium sordellii infection/Causes` | Causes | Pain and swelling round a wound, often with no fever, then a sudden fall in blood pressure. |
| `DISEASE/Clostridium sordellii infection/Found` | Found | Worldwide but rare; after injuries, childbirth, or injecting drugs. |
| `DISEASE/Clostridium sordellii infection/Prevent` | Prevent | Keeping wounds clean. |
| `DISEASE/Clostridium sordellii infection/Treat` | Treat | Surgery to remove dead tissue, and antibiotics; it is a true emergency. |
| `DISEASE/Clostridium sordellii infection/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Muscles. |

### Muscle microsporidiosis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Muscle microsporidiosis/Discovered` | Discovered | Some microsporidia, tiny fungi that live only inside cells, such as Trachipleistophora, can grow inside muscle fibres in people whose immune system is very weak. |
| `DISEASE/Muscle microsporidiosis/Causes` | Causes | Weak, painful muscles and a fever, over weeks. |
| `DISEASE/Muscle microsporidiosis/Found` | Found | Worldwide but very rare; in people with advanced HIV or on medicines after a transplant. |
| `DISEASE/Muscle microsporidiosis/Prevent` | Prevent | Treating the illness that weakened the immune system. |
| `DISEASE/Muscle microsporidiosis/Treat` | Treat | Albendazole medicine, though it does not always work. |
| `DISEASE/Muscle microsporidiosis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Muscles. |

### Taenia crassiceps infection

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Taenia crassiceps infection/Discovered` | Discovered | Taenia crassiceps is a tapeworm of foxes; a person who swallows its eggs can grow its larval cysts under the skin and in the muscles. |
| `DISEASE/Taenia crassiceps infection/Causes` | Causes | Lumps that grow under the skin and in the muscles, often of an arm or leg. |
| `DISEASE/Taenia crassiceps infection/Found` | Found | Europe and North America; almost only in people with a weak immune system. |
| `DISEASE/Taenia crassiceps infection/Prevent` | Prevent | Washing hands, and washing wild fruit and vegetables. |
| `DISEASE/Taenia crassiceps infection/Treat` | Treat | Surgery to remove the cysts, with albendazole medicine. |
| `DISEASE/Taenia crassiceps infection/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Muscles, Skin. |

### Halzoun

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Halzoun/Discovered` | Discovered | Halzoun is caused by young tongue worms (Linguatula) or liver flukes that cling to the throat after someone eats the raw liver of a sheep or goat. |
| `DISEASE/Halzoun/Causes` | Causes | Within hours of the meal, a tickle and pain in the throat, coughing, a swollen throat, and sometimes trouble breathing. |
| `DISEASE/Halzoun/Found` | Found | The Middle East, North Africa and the Mediterranean, where raw liver is eaten. |
| `DISEASE/Halzoun/Prevent` | Prevent | Cooking liver right through. |
| `DISEASE/Halzoun/Treat` | Treat | Gargling and coughing often clear the worms; a doctor can remove them, and a throat that swells badly needs emergency care. |
| `DISEASE/Halzoun/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Throat and sinuses. |

### Arcanobacterium sore throat

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Arcanobacterium sore throat/Discovered` | Discovered | Arcanobacterium haemolyticum is a bacterium spread in droplets from coughs and sneezes; the sore throat it causes looks like strep throat. |
| `DISEASE/Arcanobacterium sore throat/Causes` | Causes | A sore throat and fever, often with a red rash on the arms and chest, mostly in teenagers and young adults. |
| `DISEASE/Arcanobacterium sore throat/Found` | Found | Worldwide. |
| `DISEASE/Arcanobacterium sore throat/Prevent` | Prevent | Washing hands and covering coughs. |
| `DISEASE/Arcanobacterium sore throat/Treat` | Treat | Antibiotics such as erythromycin. |
| `DISEASE/Arcanobacterium sore throat/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Throat and sinuses. |

### Lagochilascariasis

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Lagochilascariasis/Discovered` | Discovered | Lagochilascaris minor is a roundworm of wild cats; people are thought to catch it by eating undercooked meat of wild rodents that carry its young. |
| `DISEASE/Lagochilascariasis/Causes` | Causes | Lumps and abscesses in the neck, the throat, the tonsils or behind the ear, which leak pus and worms and come back for years. |
| `DISEASE/Lagochilascariasis/Found` | Found | Central and South America, mostly the Amazon. |
| `DISEASE/Lagochilascariasis/Prevent` | Prevent | Cooking wild meat right through. |
| `DISEASE/Lagochilascariasis/Treat` | Treat | Medicines against worms, such as ivermectin or albendazole, often for a long time, and surgery to drain the abscesses. |
| `DISEASE/Lagochilascariasis/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Throat and sinuses. |

### Throat fluke infection

| Claim id | Field | What the app says |
|---|---|---|
| `DISEASE/Throat fluke infection/Discovered` | Discovered | Clinostomum is a fluke of fish-eating birds; a person who eats raw or pickled freshwater fish can swallow its young, which cling to the throat. |
| `DISEASE/Throat fluke infection/Causes` | Causes | A sore, scratchy throat a few days after the meal, sometimes with a cough; the worm can be seen in the throat. |
| `DISEASE/Throat fluke infection/Found` | Found | East Asia, mostly Japan and Korea, where raw freshwater fish is eaten. |
| `DISEASE/Throat fluke infection/Prevent` | Prevent | Cooking freshwater fish right through. |
| `DISEASE/Throat fluke infection/Treat` | Treat | A doctor removes the worm, often with tweezers through a small camera. |
| `DISEASE/Throat fluke infection/CanInfect` | Can infect (game simplification) | In the game, this disease can damage only: Throat and sinuses. |

## Part 2 — The pathogen types

What the app tells a player about each kind of invader, and how it is beaten. These sentences name our playing pieces (Monocyte, Killer T-Cell) but they are making a claim about immunology, not about the rules.


### Virus

| Claim id | Field | What the app says |
|---|---|---|
| `TYPE/virus/beat` | How it is beaten | Antibody neutralises it, or the Monocyte engulfs it. If it hides inside a cell, only the Killer T-Cell or NK Cell can reach it. |
| `TYPE/virus/hint` | In How to play | Neutralise with a matching antibody, or the Monocyte engulfs it. |
| `TYPE/virus/rest` | In How to play | If it hides inside a cell, only the Killer T-Cell or NK Cell can reach it. |

### Hidden Pathogen

| Claim id | Field | What the app says |
|---|---|---|
| `TYPE/hidden/beat` | How it is beaten | It is INSIDE one of your cells. Antibodies cannot reach it there. Killer T-Cell (never misses) or NK Cell (d6 3+). Not all of these are viruses: Toxoplasmosis and Chagas disease are PROTOZOA that live inside your cells, which is why a Killer T-Cell is the answer for them too. |
| `TYPE/hidden/hint` | In How to play | It is inside one of your own cells, where antibodies cannot go. Killer T-Cell (never misses) or NK Cell (3 or more). |
| `TYPE/hidden/rest` | In How to play | Not all are viruses: Toxoplasmosis and Chagas are protozoa that live inside cells. |

### Bacteria

| Claim id | Field | What the app says |
|---|---|---|
| `TYPE/bacteria/beat` | How it is beaten | Coat it with a matching antibody, then engulf it. Or trap the swarm in a Neutrophil NET. It divides if you ignore it! |
| `TYPE/bacteria/hint` | In How to play | Coat it with a matching antibody, then engulf it, or trap the swarm in a NET. It divides if you ignore it. |
| `TYPE/bacteria/rest` | In How to play | Up to 8 can pack into one space. |

### Toxin

| Claim id | Field | What the app says |
|---|---|---|
| `TYPE/toxin/beat` | How it is beaten | It is NOT alive. No cell can eat it, trap it or snipe it. ANTITOXIN antibodies are the only defence (2 AP to neutralise). |
| `TYPE/toxin/hint` | In How to play | Not alive: nothing can eat it, trap it or snipe it. Antitoxin antibodies only, and neutralising costs 2 AP. |

### Venom

| Claim id | Field | What the app says |
|---|---|---|
| `TYPE/venom/beat` | How it is beaten | It is NOT alive and acts far too fast for your B-cells. Only an ANTIVENOM dose works. You cannot make antibodies in time. |
| `TYPE/venom/hint` | In How to play | Not alive, and far too fast for your B-cells. Only a ready-made antivenom dose works. |
| `TYPE/venom/rest` | In How to play | There is no vaccine against it, and beating it teaches the body nothing: a second bite needs a second dose. |

### Fungus

| Claim id | Field | What the app says |
|---|---|---|
| `TYPE/fungus/beat` | How it is beaten | It CANNOT be coated. Antibodies do not opsonise fungi here. The Monocyte engulfs it directly (it has 2 HP, so that chips it), and a Neutrophil NET kills it outright. Fungi are an INNATE problem: neutrophils and macrophages do this work. |
| `TYPE/fungus/hint` | In How to play | It cannot be coated. The Monocyte engulfs it directly (2 hits, so that chips it) and a NET kills it outright. |

### Worm

| Claim id | Field | What the app says |
|---|---|---|
| `TYPE/worm/beat` | How it is beaten | Too big to swallow and immune to NETs. COAT it with an antibody, then the Eosinophil strikes (2 dmg) or degranulates (3 dmg, 2 AP, and it burns the organ). |
| `TYPE/worm/hint` | In How to play | Too big to swallow and immune to NETs. Coat it, then the Eosinophil strikes (2) or degranulates (3). |
| `TYPE/worm/rest` | In How to play | It lodges in an organ and chews it every 3 turns. |

### Malaria

| Claim id | Field | What the app says |
|---|---|---|
| `TYPE/malaria/beat` | How it is beaten | In the blood: antibodies or the Monocyte. Inside liver cells: only the Killer T-Cell or NK Cell can reach it. |
| `TYPE/malaria/hint` | In How to play | Three stages. Travelling in the blood: antibodies or the Monocyte. Inside liver cells: Killer T-Cell or NK Cell only. Back in the blood: antibodies again. |
| `TYPE/malaria/rest` | In How to play | The card has the stages. |

### Parasite

| Claim id | Field | What the app says |
|---|---|---|
| `TYPE/parasite/beat` | How it is beaten | Coat it, then STRIKE it down with the Eosinophil (2 dmg) or Monocyte (1 dmg). Once it is on its last HP the Monocyte can finally engulf it. NETs do not hold it. |
| `TYPE/parasite/hint` | In How to play | Coat it, then strike it down: Eosinophil 2 damage, Monocyte 1. |
| `TYPE/parasite/rest` | In How to play | Once it is on its last hit point the Monocyte can finally swallow it. Antibodies may try to neutralise Sleeping sickness, but on a roll of 1 to 3 it changes its coat and the antibody no longer fits. |

## Part 3 — The cells

Seven cells a player commands, each with a card, and seven resident macrophages named for the tissue they live in. **Fourteen named cell types in total.** A cell name is repeated more often than any sentence in the app, because it is what the player calls the piece for the whole game, so a wrong name is the most-repeated error available to us.


### Monocyte

| Claim id | Field | What the app says |
|---|---|---|
| `CELL/macrophage/Name` | The name we use | The app calls this piece the Monocyte, for the real-world macrophage. |
| `CELL/macrophage/role` | What it does | The big eater. It engulfs one pathogen at a time, the first each turn free and then 1 Action Point each, and every meal raises antigen presentation, the bridge that switches on the adaptive cells. |
| `CELL/macrophage/home` | Where it comes from | Made in the marrow. It circulates in the blood as a monocyte and enters tissue where it is needed, maturing into a macrophage there. In the game it starts in the Bloodstream and goes wherever you send it. |
| `CELL/macrophage/bestAgainst` | What it is best against | Viruses and coated bacteria on its own space, and blood-stage malaria. It cannot swallow a worm or a full-strength protozoan. Those are physically too big and must be struck down first. |
| `CELL/macrophage/deficiency` | What happens without it | Without phagocytes, bacteria and fungi are never cleared, and nothing is ever presented to the adaptive team, so antibodies and killer cells never get their start. |
| `CELL/macrophage/fact` | Card fact | A macrophage can engulf tuberculosis bacteria and still fail to kill them. It takes a helper T-cell signal to finish the job, which is why tuberculosis wakes up when helper T-cell counts fall. |
| `CELL/macrophage/hint` | In How to play | Engulf: free once a turn, then 1 AP. Swallows a virus, a coated bacterium, a fungus, blood-stage malaria, or a parasite already down to its last hit point. |
| `CELL/macrophage/rest` | In How to play | Strike: 1 damage to a coated worm or parasite. |

### Neutrophil

| Claim id | Field | What the app says |
|---|---|---|
| `CELL/neutrophil/Name` | The name we use | The app calls this piece the Neutrophil, for the real-world neutrophil. |
| `CELL/neutrophil/role` | What it does | The first responder. It swarms a site and destroys every living microbe standing there at once. Then it is spent, and the marrow takes four turns to replace it, or two with a primed Helper T-Cell in the Bloodstream. |
| `CELL/neutrophil/home` | Where it comes from | The bloodstream, in enormous numbers: the most abundant white cell in the body, made and replaced by the marrow continuously. In the game it starts in the Bloodstream and moves two steps per Action Point. |
| `CELL/neutrophil/bestAgainst` | What it is best against | A swarm: bacteria, fungi and viruses standing together on one space. Not worms, not toxins, and nothing hiding inside one of your own cells. |
| `CELL/neutrophil/deficiency` | What happens without it | Neutropenia, too few neutrophils, as after chemotherapy, leaves the body open to bacterial and fungal infections that are normally stopped within hours. |
| `CELL/neutrophil/fact` | Card fact | Neutrophils live only a day or so, and the marrow makes about a hundred billion of them every day. Their NETs are webs of their own DNA, thrown out to trap and kill microbes. |
| `CELL/neutrophil/hint` | In How to play | NET: traps the living microbes on its own space that are outside your cells. |
| `CELL/neutrophil/rest` | In How to play | Then it is spent and returns after 4 turns, or 2 if a primed Helper T-Cell is in the bloodstream. |

### B-Cell

| Claim id | Field | What the app says |
|---|---|---|
| `CELL/bcell/Name` | The name we use | The app calls this piece the B-Cell, for the real-world bcell. |
| `CELL/bcell/role` | What it does | The antibody factory. It produces antibodies of one class at a time; the antibodies then coat or neutralise pathogens of that class wherever they are. |
| `CELL/bcell/home` | Where it comes from | Made in the bone marrow. The B stands for the bursa of Fabricius, the organ in birds where B-cells were first found; the bone marrow happens to start with B too. In the game it starts in the Bloodstream and produces from wherever it stands, best beside a primed Helper T-Cell, which adds one antibody per action. |
| `CELL/bcell/bestAgainst` | What it is best against | Anything with an antigen class. Its antibodies coat bacteria, worms and parasites so other cells can attack them, and neutralise viruses and toxins outright. A novel antigen is out of reach until clonal selection finds the one clone that fits it. |
| `CELL/bcell/deficiency` | What happens without it | No B-cells means no antibodies: bacteria and toxins outside cells run unchecked, and there is nothing for a vaccine to build on. The human version is X-linked agammaglobulinaemia. |
| `CELL/bcell/fact` | Card fact | Your body already carries B-cells for antigens it has never met. Finding the one that fits a new pathogen, clonal selection, is why a first response takes days, and why the second time is fast. |
| `CELL/bcell/hint` | In How to play | Never moves. Produce antibodies of one antigen class. |
| `CELL/bcell/rest` | In How to play | Coat a bacterium, worm or parasite. Neutralise a virus, or a toxin for 2 AP, or try it on Sleeping sickness: on a roll of 1 to 3 its coat changes and the antibody is lost. Vaccinate, 5 AP in total, against anything but a venom. Search for the clone, 3 AP, for Pathogen X. |

### Killer T-Cell

| Claim id | Field | What the app says |
|---|---|---|
| `CELL/tcell/Name` | The name we use | The app calls this piece the Killer T-Cell, for the real-world tcell. |
| `CELL/tcell/role` | What it does | The sniper. It kills infected cells, anything hiding inside one of your own cells, from a distance, and it never misses. |
| `CELL/tcell/home` | Where it comes from | Matured in the thymus (the T), then circulating. In the game it starts in the Bloodstream and strikes along its own route or branch within its range: 3 on Easy, 2 on Normal and Hard, +1 beside a primed Helper T-Cell. |
| `CELL/tcell/bestAgainst` | What it is best against | Hidden viruses and the protozoa that live inside cells: Toxoplasma, Chagas, liver-stage malaria, a parasite inside a resident macrophage. Useless against anything out in the open. |
| `CELL/tcell/deficiency` | What happens without it | Without killer T-cells, a virus that hides inside cells is never cleared, because the infected cell is never destroyed. Reactivating viruses like shingles are what a weakened T-cell system lets through. |
| `CELL/tcell/fact` | Card fact | A killer T-cell recognises an infected cell by the fragments of virus that cell displays on its own surface. The cell reports its own infection. |
| `CELL/tcell/hint` | In How to play | Snipe: destroys a pathogen hiding inside one of your cells. Never misses. |
| `CELL/tcell/rest` | In How to play | Range 3 on Easy, 2 on Normal and Hard, +1 while a primed Helper stands with it. |

### Helper T-Cell

| Claim id | Field | What the app says |
|---|---|---|
| `CELL/helper/Name` | The name we use | The app calls this piece the Helper T-Cell, for the real-world helper. |
| `CELL/helper/role` | What it does | The conductor. It kills nothing and takes no attacking action; it licenses other cells by standing with them, but only once it has been primed by antigen presentation. |
| `CELL/helper/home` | Where it comes from | The Bloodstream at the start. Where it stands afterwards is the whole game: beside the B-Cell, beside the Killer T-Cell, beside the Eosinophil, or parked in the blood. |
| `CELL/helper/bestAgainst` | What it is best against | Nothing directly. Beside the B-Cell: +1 antibody per action. Beside the Killer T-Cell: +1 range. Beside the Eosinophil: +1 step. Standing in the Bloodstream: the Neutrophil returns in 2 turns instead of 4. |
| `CELL/helper/deficiency` | What happens without it | HIV destroys helper T-cells, and the whole adaptive system collapses with them. That is what AIDS is: not the virus's own damage but the loss of the coordinating layer, leaving the body open to infections it would normally handle easily. |
| `CELL/helper/fact` | Card fact | Its three bonuses are real T-helper subsets: Th2 releases IL-5 to recruit eosinophils; Th17 releases IL-17, which drives G-CSF and steps up neutrophil production in the marrow; and direct contact is what licenses a B-cell to make antibodies properly. |
| `CELL/helper/hint` | In How to play | It kills nothing. It licenses your other cells, and only after it has been primed. |
| `CELL/helper/rest` | In How to play | Priming means an antigen has been presented, which happens the first time any of your cells engulfs or destroys a pathogen. With the B-Cell: +1 antibody per action. With the Killer T-Cell: +1 range. With the Eosinophil: +1 step. In the bloodstream: the Neutrophil returns in 2 turns. |

### NK Cell

| Claim id | Field | What the app says |
|---|---|---|
| `CELL/nk/Name` | The name we use | The app calls this piece the NK Cell, for the real-world nk. |
| `CELL/nk/role` | What it does | The innate killer. It needs no antigen and no priming, so it attacks an infected cell at once, but it rolls a die, and hits on a 3 or more. |
| `CELL/nk/home` | Where it comes from | The bloodstream, patrolling on its own. In the game it starts in the Bloodstream, moves two steps per Action Point, and reaches one step around it. |
| `CELL/nk/bestAgainst` | What it is best against | The same hidden targets as the Killer T-Cell, viruses and protozoa inside your own cells, earlier and less reliably. Its reach is one step; the Killer T-Cell reaches further and never misses. |
| `CELL/nk/deficiency` | What happens without it | People born without NK cells suffer repeated, severe herpesvirus infections: the viruses that hide inside cells early, before the T-cells are ready. |
| `CELL/nk/fact` | Card fact | NK cells kill cells that have stopped showing their identity papers. A virus that hides a cell's surface markers from T-cells makes that cell a target for NK cells instead. |
| `CELL/nk/hint` | In How to play | NK strike: attacks a hidden or infected cell within one step, on a die roll of 3 or more. |
| `CELL/nk/rest` | In How to play | Needs no antigen and no antibody. |

### Eosinophil

| Claim id | Field | What the app says |
|---|---|---|
| `CELL/eosinophil/Name` | The name we use | The app calls this piece the Eosinophil, for the real-world eosinophil. |
| `CELL/eosinophil/role` | What it does | The anti-parasite specialist. It strikes a coated worm or parasite for 2 damage, or degranulates for 3, enough to kill a worm outright, at the price of burning the organ it stands in and four turns spent. |
| `CELL/eosinophil/home` | Where it comes from | Made in the marrow, circulating in small numbers and recruited to wherever a parasite is. In the game it starts in the Bloodstream and gains a step beside a primed Helper T-Cell. That is IL-5. |
| `CELL/eosinophil/bestAgainst` | What it is best against | Worms and large parasites, once antibodies have coated them. It cannot touch an uncoated one, and it is no use against bacteria or viruses. |
| `CELL/eosinophil/deficiency` | What happens without it | Without eosinophils the body loses its specialist weapon against worms, and some worm infections take longer to clear. Where they are over-active, the same granules turn on the body's own airways. That is asthma and allergy. |
| `CELL/eosinophil/fact` | Card fact | Eosinophil granules are indiscriminate poison. That is why parasitic infections cause chronic inflammation and scarring, and why degranulating should feel like a decision rather than a free hit. |
| `CELL/eosinophil/hint` | In How to play | Strike: 2 damage to a coated worm or parasite. |
| `CELL/eosinophil/rest` | In How to play | Degranulate, 2 AP: 3 damage, enough to kill a worm outright, but it burns the organ it stands in and the cell is spent for 4 turns. |

### The resident macrophages

| Claim id | Field | What the app says |
|---|---|---|
| `CELL/resident/hint` | In How to play | One lives in each organ. Patrol: 1 AP per step along its own organ branch. |
| `CELL/resident/rest` | In How to play | It may never leave that branch, and it must be out on the branch to meet anything: nothing can be engulfed in the organ box itself. Engulf, free once per turn: destroy one virus or coated bacterium on its space. Recall, 1 AP: straight back to its organ box from any step. |

### Cardiac macrophage

| Claim id | Field | What the app says |
|---|---|---|
| `CELL/resident/heart` | The name we use | The macrophage that lives in the Heart is called the Cardiac macrophage. |

### Alveolar macrophage

| Claim id | Field | What the app says |
|---|---|---|
| `CELL/resident/lungs` | The name we use | The macrophage that lives in the Lungs is called the Alveolar macrophage. |

### Kupffer cell

| Claim id | Field | What the app says |
|---|---|---|
| `CELL/resident/liver` | The name we use | The macrophage that lives in the Liver is called the Kupffer cell. |

### Microglia

| Claim id | Field | What the app says |
|---|---|---|
| `CELL/resident/brain` | The name we use | The macrophage that lives in the Brain is called the Microglia. |

### Marrow macrophage

| Claim id | Field | What the app says |
|---|---|---|
| `CELL/resident/marrow` | The name we use | The macrophage that lives in the Bone Marrow is called the Marrow macrophage. |

### Splenic macrophage

| Claim id | Field | What the app says |
|---|---|---|
| `CELL/resident/spleen` | The name we use | The macrophage that lives in the Spleen is called the Splenic macrophage. |

### Renal macrophage

| Claim id | Field | What the app says |
|---|---|---|
| `CELL/resident/kidneys` | The name we use | The macrophage that lives in the Kidneys is called the Renal macrophage. |

### Dermal macrophage

| Claim id | Field | What the app says |
|---|---|---|
| `CELL/resident/skin` | The name we use | The macrophage that lives in the Skin is called the Dermal macrophage. |

### Intestinal macrophage

| Claim id | Field | What the app says |
|---|---|---|
| `CELL/resident/gut` | The name we use | The macrophage that lives in the Gut is called the Intestinal macrophage. |

### Mucosal macrophage

| Claim id | Field | What the app says |
|---|---|---|
| `CELL/resident/tract` | The name we use | The macrophage that lives in the Urinary and reproductive tract is called the Mucosal macrophage. |

### Ocular macrophage

| Claim id | Field | What the app says |
|---|---|---|
| `CELL/resident/eyes` | The name we use | The macrophage that lives in the Eyes is called the Ocular macrophage. |

### Osteal macrophage

| Claim id | Field | What the app says |
|---|---|---|
| `CELL/resident/bones` | The name we use | The macrophage that lives in the Bones and joints is called the Osteal macrophage. |

### Oral macrophage

| Claim id | Field | What the app says |
|---|---|---|
| `CELL/resident/mouth` | The name we use | The macrophage that lives in the Mouth and teeth is called the Oral macrophage. |

### Ear macrophage

| Claim id | Field | What the app says |
|---|---|---|
| `CELL/resident/ears` | The name we use | The macrophage that lives in the Ears is called the Ear macrophage. |

### Muscle macrophage

| Claim id | Field | What the app says |
|---|---|---|
| `CELL/resident/muscles` | The name we use | The macrophage that lives in the Muscles is called the Muscle macrophage. |

### Tonsil macrophage

| Claim id | Field | What the app says |
|---|---|---|
| `CELL/resident/throat` | The name we use | The macrophage that lives in the Throat and sinuses is called the Tonsil macrophage. |

## Part 4 — The antigen classes

The app groups pathogens into six classes by what an antibody actually binds to, and shows this description of each. Which disease we put in which class is a game decision and is not included; whether the description of the class is true is not.


### Enveloped virus

| Claim id | Field | What the app says |
|---|---|---|
| `CLASS/ENV` | What it is | Wrapped in a stolen piece of your own cell membrane, studded with spike proteins. Antibodies target the spikes. |

### Naked virus

| Claim id | Field | What the app says |
|---|---|---|
| `CLASS/NAK` | What it is | No envelope. A bare protein shell. Tough, survives on surfaces, and antibodies must grip the capsid itself. |

### Extracellular bacterium

| Claim id | Field | What the app says |
|---|---|---|
| `CLASS/EXB` | What it is | Lives outside your cells, often behind a slimy capsule. Antibodies opsonise it so phagocytes can grip it. |

### Intracellular bacterium

| Claim id | Field | What the app says |
|---|---|---|
| `CLASS/ICB` | What it is | Hides INSIDE your cells, where antibodies struggle to follow. This is why TB is so hard to kill. |

### Toxin (antitoxin)

| Claim id | Field | What the app says |
|---|---|---|
| `CLASS/TOX` | What it is | Not alive at all. Cannot be eaten. Antibodies (antitoxin) are the ONLY defence. |

### Eukaryotic parasite

| Claim id | Field | What the app says |
|---|---|---|
| `CLASS/EUK` | What it is | Fungi, worms and protozoa. Complex cells like ours, so they are hard to target without harming yourself. |

## Part 5 — The organs

What the app says about how infection reaches each organ. The damage each organ takes before it is lost is a game number and is not included.


### Heart

| Claim id | Field | What the app says |
|---|---|---|
| `ORGAN/heart` | How infection reaches it | The heart itself can be infected. Staph on the valves (endocarditis), Lyme carditis, viral myocarditis. Germs only passing through the bloodstream do NOT infect it; only germs that target heart tissue do. |

### Lungs

| Claim id | Field | What the app says |
|---|---|---|
| `ORGAN/lungs` | How infection reaches it | Damaged lungs mean poor gas exchange. The whole body weakens. |

### Liver

| Claim id | Field | What the app says |
|---|---|---|
| `ORGAN/liver` | How infection reaches it | The liver makes many defence proteins; damage it and antibody supply falls. |

### Bone Marrow

| Claim id | Field | What the app says |
|---|---|---|
| `ORGAN/marrow` | How infection reaches it | All immune cells are made in the marrow. |

### Brain

| Claim id | Field | What the app says |
|---|---|---|
| `ORGAN/brain` | How infection reaches it | Immune privilege: the blood-brain barrier keeps immune cells out, so it is hard to defend and cannot take much damage. |

### Spleen

| Claim id | Field | What the app says |
|---|---|---|
| `ORGAN/spleen` | How infection reaches it | The spleen filters encapsulated bacteria from the blood. Without it, bacterial infection runs wild. |

### Kidneys

| Claim id | Field | What the app says |
|---|---|---|
| `ORGAN/kidneys` | How infection reaches it | Damaged kidneys leak antibodies into the urine. A real cause of secondary immunodeficiency. |

### Skin

| Claim id | Field | What the app says |
|---|---|---|
| `ORGAN/skin` | How infection reaches it | The skin is the body's first barrier. Broken or burned skin lets germs in faster and deeper, which is why burns so often become infected. |

### Gut

| Claim id | Field | What the app says |
|---|---|---|
| `ORGAN/gut` | How infection reaches it | The gut lining is a barrier. When it is damaged, germs get through faster, and the body's own gut bacteria can leak into the blood, a real cause of sepsis. |

### Urinary and reproductive tract

| Claim id | Field | What the app says |
|---|---|---|
| `ORGAN/tract` | How infection reaches it | The lining of the urinary and reproductive tract is a barrier. Once it is inflamed or sore, other germs get through it more easily, which is why one sexually transmitted infection raises the risk of catching another. |

### Eyes

| Claim id | Field | What the app says |
|---|---|---|
| `ORGAN/eyes` | How infection reaches it | The eye is a window the body keeps clear. To protect it, the body holds back inflammation there, which is called immune privilege, because inflammation scars the eye. A scarred eye sees less, and that is how trachoma and river blindness blind people. |

### Bones and joints

| Claim id | Field | What the app says |
|---|---|---|
| `ORGAN/bones` | How infection reaches it | Bone and the inside of a joint have a poor blood supply, so the body's defences reach them slowly and an infection there is hard to clear. Bone also heals slowly: a broken or infected bone takes weeks or months to mend. |

### Mouth and teeth

| Claim id | Field | What the app says |
|---|---|---|
| `ORGAN/mouth` | How infection reaches it | The mouth is the way in for everything swallowed, and home to hundreds of kinds of bacteria. When the gums are sore and bleeding, those bacteria can get into the blood, which is one way the valves of the heart become infected. |

### Ears

| Claim id | Field | What the app says |
|---|---|---|
| `ORGAN/ears` | How infection reaches it | The middle ear is joined to the back of the nose by the Eustachian tube, so germs from a cold can climb into it. Behind the ear is the mastoid bone, and beyond it the brain, which is why an ear infection left alone can become meningitis. Losing your hearing is a real harm, but not one the body dies of. |

### Muscles

| Claim id | Field | What the app says |
|---|---|---|
| `ORGAN/muscles` | How infection reaches it | Muscle that is badly damaged breaks down and spills a protein called myoglobin into the blood. The kidneys filter it out, and too much of it clogs and harms them, which is why a crushed or infected muscle can lead to kidney failure. A body can live with badly damaged muscles: the danger is to the kidneys. |

### Throat and sinuses

| Claim id | Field | What the app says |
|---|---|---|
| `ORGAN/throat` | How infection reaches it | The nose, the sinuses and the throat are lined with sticky mucus that traps germs, and the tonsils at the back of the throat are full of immune cells. When the lining is sore and swollen, germs get through it more easily. A throat that swells shut can stop a person breathing, which is why some throat infections are emergencies. |

## Part 6 — Why each event happens

Things that happen to the body during a game. Each carries a one-sentence reason, which is the app explaining pathophysiology in the smallest space it ever uses, and therefore where a compression error is most likely. What the event does in the game is not included.


### Immunosuppression

| Claim id | Field | What the app says |
|---|---|---|
| `EVENT/immunosuppression` | The reason given | Stress or malnutrition blunts the response. |

### Neutropenia

| Claim id | Field | What the app says |
|---|---|---|
| `EVENT/neutropenia` | The reason given | Neutrophil count crashes. |

### Lymphopenia

| Claim id | Field | What the app says |
|---|---|---|
| `EVENT/lymphopenia` | The reason given | A virus is destroying lymphocytes. |

### Antibody shortage

| Claim id | Field | What the app says |
|---|---|---|
| `EVENT/antibodyShortage` | The reason given | Plasma cells can't keep up. |

### Fatigue

| Claim id | Field | What the app says |
|---|---|---|
| `EVENT/fatigue` | The reason given | The whole body is exhausted: <b>1 fewer Action Point this turn only</b>. |

### Co-infection

| Claim id | Field | What the app says |
|---|---|---|
| `EVENT/coInfection` | The reason given | A second germ slips in while you're busy. |

### Acute-phase surge

| Claim id | Field | What the app says |
|---|---|---|
| `EVENT/surge` | The reason given | Inflammation floods the tissue with defenders: <b>+2 Action Points this turn only</b>. (Acute-phase proteins and a burst of cells released from the marrow.) |

### Passive antibodies

| Claim id | Field | What the app says |
|---|---|---|
| `EVENT/passiveAntibodies` | The reason given | A booster tops up your antibodies. |

### Fever

| Claim id | Field | What the app says |
|---|---|---|
| `EVENT/fever` | The reason given | Raised temperature slows the invaders (at an energy cost). |

### Malaria relapse

| Claim id | Field | What the app says |
|---|---|---|
| `EVENT/malariaRelapse` | The reason given | A dormant hypnozoite of P. vivax woke up in your liver — months later, from nothing. This is why vivax malaria needs a second drug to clear the liver. |

### Dengue — antibody-dependent enhancement

| Claim id | Field | What the app says |
|---|---|---|
| `EVENT/dengueADE` | The reason given | Your dengue antibodies from last time do NOT neutralise this serotype — they HELP it into your cells. Your own immune memory is being used against you. This is why the second dengue infection is the dangerous one. |

### TB reactivation

| Claim id | Field | What the app says |
|---|---|---|
| `EVENT/tbReactivation` | The reason given | Latent TB woke up while your defences were down. A quarter of the world carries TB silently. |

### Shingles

| Claim id | Field | What the app says |
|---|---|---|
| `EVENT/shingles` | The reason given | The chickenpox virus never left — it hid in your nerves for years and has re-emerged. |

### Post-influenza pneumonia

| Claim id | Field | What the app says |
|---|---|---|
| `EVENT/postFluPneumonia` | The reason given | Flu stripped your airway lining and bacteria moved in. This is what killed most victims of the 1918 pandemic — not the flu itself. |

### Rheumatic fever

| Claim id | Field | What the app says |
|---|---|---|
| `EVENT/rheumaticFever` | The reason given | MOLECULAR MIMICRY: your anti-Strep antibodies cannot tell the difference between the bacterium and your own heart valve — so they are attacking your heart. A leading cause of heart disease in Indian children. |

### Cytokine storm

| Claim id | Field | What the app says |
|---|---|---|
| `EVENT/cytokineStorm` | The reason given | Your immune response went into overdrive and the inflammation itself burned an organ. This is what killed young, healthy people in COVID and in 1918 — the response, not the germ. |

## Part 7 — "Why it works this way"

Fifteen passages that explain how immunity works in general, rather than describing one disease. These are the ones most likely to be quoted at a science fair or read aloud by a teacher, and they make the broadest claims in the app.


### Why surviving the window is not the win

| Claim id | Field | What the app says |
|---|---|---|
| `WHY/window` | The passage | Real infections do not end when the exposure stops. They end when the last organism is cleared. A person is not well the moment they stop being infected; they are well when their body has finished the job. That is why surviving the window is not a win. |

### Why the Blood route is short

| Claim id | Field | What the app says |
|---|---|---|
| `WHY/bloodRoute` | The passage | The Blood route is short because a needle, a transfusion or a deep wound puts an infection straight into the bloodstream, skipping the skin, the mucus and the stomach acid that stop almost everything else. Bloodborne infection is fast because it has cheated the barriers. |

### Why the lymphatic shortcuts join the routes they do

| Claim id | Field | What the app says |
|---|---|---|
| `WHY/lymphatics` | The passage | Mucosal surfaces share a common defensive system (MALT), and skin wounds drain to shared regional lymph nodes. A needle into a vein bypasses lymphatic drainage entirely, which is exactly why the Blood route has no shortcut. |

### Why the Brain is so hard to defend

| Claim id | Field | What the app says |
|---|---|---|
| `WHY/brain` | The passage | The blood-brain barrier deliberately keeps immune cells out, to protect neurons that cannot be replaced. That protection is also a weakness: it is why brain infections are so hard to clear, and why the Brain has only 2 integrity instead of 3. |

### Why you start with no antibodies

| Claim id | Field | What the app says |
|---|---|---|
| `WHY/noAntibodies` | The passage | You start with zero antibodies because the first adaptive response genuinely takes five to ten days: the one matching B-cell must be found among millions and then multiplied. The innate cells exist to buy exactly those days. |

### Why worms do not multiply inside you

| Claim id | Field | What the app says |
|---|---|---|
| `WHY/worms` | The passage | Worms are large animals that burrow into tissue rather than travelling in the blood like a virus. And unlike bacteria they cannot multiply inside you: most human worms lay eggs that must leave the body and develop outside. A person's worm burden grows through repeated exposure, not internal breeding, which is why two per game is biologically honest as well as playable. |

### Why coating a toxin-maker stops its countdown

| Claim id | Field | What the app says |
|---|---|---|
| `WHY/toxinMakers` | The passage | Coating a toxin-making bacterium stops its countdown completely: a coated bacterium never advances toward releasing its toxin. That is the game rewarding you for dealing with tetanus early, which is exactly the clinical advice. |

### Why coating is not killing

| Claim id | Field | What the app says |
|---|---|---|
| `WHY/coating` | The passage | Coating is separated from killing on purpose. An antibody is a handle, not a weapon. This is opsonisation, and it is why the B-Cell and the Monocyte have to work as a pair. |

### Why the Helper must be primed first

| Claim id | Field | What the app says |
|---|---|---|
| `WHY/priming` | The passage | A naive helper T-cell genuinely cannot help anyone until a dendritic cell presents it an antigen. The three bonuses are the real T-helper subsets: Th2 releases IL-5 to recruit eosinophils, Th17 releases IL-17 which drives G-CSF and steps up neutrophil production in the marrow, and helper contact is what licenses a B-cell to make antibodies properly. |

### Why the NK Cell rolls a die

| Claim id | Field | What the app says |
|---|---|---|
| `WHY/nkCell` | The passage | The NK cell is innate: it needs no antibody, no antigen presentation and no priming, so it works from turn one. The die is the honest price of that speed. It is fast and always available, but less precise than a Killer T-Cell. |

### Why the Eosinophil burns the organ it stands in

| Claim id | Field | What the app says |
|---|---|---|
| `WHY/eosinophil` | The passage | Eosinophil granules are indiscriminate poison. Killing a parasite inside tissue damages that tissue, which is why parasitic infections cause chronic inflammation and scarring, and why degranulating should feel like a decision rather than a free hit. |

### Why a resident never leaves its organ

| Claim id | Field | What the app says |
|---|---|---|
| `WHY/residents` | The passage | Tissue-resident macrophages, Kupffer cells in the liver, alveolar macrophages in the lungs, microglia in the brain, live permanently in one organ and never circulate. The 'never leaves' rule is what tissue-residency means. |

### Why malaria needs three different defences

| Claim id | Field | What the app says |
|---|---|---|
| `WHY/malaria` | The passage | This is the clearest example in medicine of why the same pathogen needs different defences at different moments. The RTS,S malaria vaccine targets the travelling sporozoite precisely because that brief window is when antibodies can act at all. |

### Why you must vaccinate on Normal and Hard

| Claim id | Field | What the app says |
|---|---|---|
| `WHY/vaccines` | The passage | On the harder modes the game forces the real public-health lesson: waiting to catch a disease is a terrible strategy. A vaccine gives you the memory without the illness, and paying 5 Action Points before an outbreak is far cheaper than fighting it twice. |

### Why Pathogen X takes so long to answer

| Claim id | Field | What the app says |
|---|---|---|
| `WHY/pathogenX` | The passage | This is clonal selection, and the delay is the point: it is precisely why a genuinely new virus is so dangerous. Your body is not missing the tools; it is searching a library of a hundred million receptor shapes for the one that fits. |

## Part 8 — General statements about how the body works

Sentences from How to play that explain immunology in general rather than describing one disease, cell or pathogen. Rules text is filtered out aggressively, so this part is short by design: most of what How to play says about a particular cell or invader has already appeared under that subject in Parts 2 and 3.


### How to play

| Claim id | Field | What the app says |
|---|---|---|
| `TEXT/help.libraryLead` | libraryLead | Reference, for when you meet a pathogen you do not know: |
| `TEXT/help.s1.p2` | s1.p2 | Each of you commands one immune cell. Alone, every cell is nearly useless: the Monocyte cannot swallow a worm, the Killer T-Cell cannot touch a toxin, and the B-Cell's antibodies cannot reach anything hiding inside your own cells. Together, you can hold. |
| `TEXT/help.s7.p1` | s7.p1 | An antibody only fits its own antigen class. Making the wrong one is wasted work. |
| `TEXT/help.s9.rare` | s9.rare | A few cards carry rarer events that fire at the end of a spread, such as a malaria relapse or shingles. The log names each one and says why. |

---

*2455 claims: 2299 diseases, 25 types, 74 cells, 6 classes, 16 organs, 16 events, 15 why, 4 elsewhere.*
