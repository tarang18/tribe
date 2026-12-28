// Initial Data & Seed Knowledge for GymTrack
// Includes high-res visual depictions, YouTube tutorial embeds, and biomechanical form cues for every exercise.

export const EXERCISE_LIBRARY = [
  // =================== CHEST ===================
  {
    id: 'bench_press',
    name: 'Barbell Bench Press',
    muscle: 'Chest',
    secondary: ['Triceps', 'Front Delts'],
    equipment: 'Barbell',
    type: 'strength',
    videoUrl: 'https://www.youtube-nocookie.com/embed/rT7DgCr-3pg',
    thumbnailUrl: 'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?w=600&auto=format&fit=crop&q=80',
    instructions: [
      'Lie flat on the bench with eyes directly under the racked bar. Plant feet firmly into the floor.',
      'Grip the bar slightly wider than shoulder-width. Retract your scapulae (pinch shoulder blades together).',
      'Unrack the bar and lower it with control to your mid-chest while tucking elbows at ~75 degrees.',
      'Press upward forcefully by driving through the floor and engaging your pectorals until elbows lockout.'
    ],
    formTips: [
      'Keep shoulder blades pinned to the bench throughout the entire set.',
      'Maintain a slight natural arch in lower back without lifting hips off the bench.',
      'Never bounce the barbell off your sternum.'
    ],
    commonMistakes: ['Flaring elbows out to 90 degrees (stresses rotator cuff)', 'Lifting butt off bench'],
    breathing: 'Inhale deeply as you lower the bar; exhale powerfully on the pressing drive.'
  },
  {
    id: 'incline_db_press',
    name: 'Incline Dumbbell Press',
    muscle: 'Chest',
    secondary: ['Front Delts', 'Triceps'],
    equipment: 'Dumbbell',
    type: 'hypertrophy',
    videoUrl: 'https://www.youtube-nocookie.com/embed/8iPEnn-ltC8',
    thumbnailUrl: 'https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?w=600&auto=format&fit=crop&q=80',
    instructions: [
      'Set an adjustable bench to a 30° to 45° angle. Sit with dumbbells resting upright on your knees.',
      'Kick the dumbbells back to shoulder height as you lie back, keeping chest proud.',
      'Press the dumbbells up and slightly inward in an arc until arms are extended overhead.',
      'Lower under control until dumbbells reach upper chest level, feeling a deep pec stretch.'
    ],
    formTips: [
      'Angle bench at 30 degrees for maximum clavicular upper chest activation.',
      'Tuck elbows slightly rather than flaring wide.'
    ],
    commonMistakes: ['Setting bench angle too steep (>45° becomes shoulder press)', 'Banging weights together at top'],
    breathing: 'Inhale on the negative; exhale through the pressing movement.'
  },
  {
    id: 'cable_crossover',
    name: 'Cable Chest Flyes',
    muscle: 'Chest',
    secondary: ['Front Delts'],
    equipment: 'Cable',
    type: 'hypertrophy',
    videoUrl: 'https://www.youtube-nocookie.com/embed/taI4XduLpTk',
    thumbnailUrl: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=600&auto=format&fit=crop&q=80',
    instructions: [
      'Set cable pulleys at chest height. Step forward into a staggered stance with a slight forward torso lean.',
      'With elbows slightly bent, sweep arms forward and inward in a hugging motion.',
      'Squeeze chest muscles hard for 1 full second at peak contraction.',
      'Slowly reverse the motion back to full horizontal stretch.'
    ],
    formTips: ['Keep elbows locked in a fixed soft bend; avoid turning this into a press.'],
    commonMistakes: ['Using excessive momentum or swaying torso'],
    breathing: 'Exhale as you bring hands together; inhale as arms open wide.'
  },
  {
    id: 'dips_chest',
    name: 'Chest Dips',
    muscle: 'Chest',
    secondary: ['Triceps', 'Front Delts'],
    equipment: 'Bodyweight',
    type: 'strength',
    videoUrl: 'https://www.youtube-nocookie.com/embed/2z8JmcrW-As',
    thumbnailUrl: 'https://images.unsplash.com/photo-1598971639058-fab3c3109a00?w=600&auto=format&fit=crop&q=80',
    instructions: [
      'Support yourself on parallel bars with arms straight and shoulders depressed.',
      'Lean your torso forward at roughly 30 degrees and flare elbows slightly outward.',
      'Lower yourself until upper arms are parallel to the floor (approx 90 degree elbow bend).',
      'Push through your palms to return to starting position while maintaining forward lean.'
    ],
    formTips: ['A forward torso lean emphasizes lower chest; upright posture shifts focus to triceps.'],
    commonMistakes: ['Shrugging shoulders up toward ears', 'Going too deep with poor mobility'],
    breathing: 'Inhale on descent; exhale pushing up.'
  },
  {
    id: 'pushups',
    name: 'Push-ups',
    muscle: 'Chest',
    secondary: ['Core', 'Triceps'],
    equipment: 'Bodyweight',
    type: 'endurance',
    videoUrl: 'https://www.youtube-nocookie.com/embed/IODxDxX7oi4',
    thumbnailUrl: 'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?w=600&auto=format&fit=crop&q=80',
    instructions: [
      'Assume high plank position with hands slightly wider than shoulder-width.',
      'Engage glutes and core so body forms a straight line from head to heels.',
      'Lower chest until 1-2 inches above floor, keeping elbows at a 45-degree angle.',
      'Press the floor away to return to top plank.'
    ],
    formTips: ['Screw hands into the ground to create external shoulder rotation torque.'],
    commonMistakes: ['Sagging hips', 'Flaring elbows outward like a T'],
    breathing: 'Inhale going down; exhale pushing up.'
  },

  // =================== BACK ===================
  {
    id: 'deadlift',
    name: 'Conventional Deadlift',
    muscle: 'Back',
    secondary: ['Glutes', 'Hamstrings', 'Traps', 'Core'],
    equipment: 'Barbell',
    type: 'strength',
    videoUrl: 'https://www.youtube-nocookie.com/embed/op9kVnSso6Q',
    thumbnailUrl: 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=600&auto=format&fit=crop&q=80',
    instructions: [
      'Stand with feet hip-width apart, barbell over mid-foot (1 inch from shins).',
      'Hinge hips back and grip bar just outside knees. Pull chest up and pack lats tightly.',
      'Take deep belly breath, brace core, and drive feet through floor.',
      'Keep bar dragging close to shins and thighs until standing tall at full hip extension.'
    ],
    formTips: ['Engage lats as if squeezing oranges in your armpits before pulling.'],
    commonMistakes: ['Rounding lumbar lower back', 'Hyperextending spine at lockout'],
    breathing: 'Valsalva maneuver: deep diaphragmatic inhale and brace before pull; exhale past lockout.'
  },
  {
    id: 'barbell_row',
    name: 'Bent-Over Barbell Row',
    muscle: 'Back',
    secondary: ['Biceps', 'Rear Delts', 'Rhomboids'],
    equipment: 'Barbell',
    type: 'strength',
    videoUrl: 'https://www.youtube-nocookie.com/embed/FWJR5Ve8gkQ',
    thumbnailUrl: 'https://images.unsplash.com/photo-1534367507873-d2d7e24c797f?w=600&auto=format&fit=crop&q=80',
    instructions: [
      'Hinge hips back to a 45-degree torso angle with slight knee bend and neutral spine.',
      'Hold barbell with overhand grip slightly wider than shoulder-width.',
      'Pull elbows back towards hips, bringing bar to touch lower ribcage/navel.',
      'Pause for a fraction of a second, then lower under control.'
    ],
    formTips: ['Pull through your elbows rather than yanking with biceps.'],
    commonMistakes: ['Using momentum to bounce torso upright'],
    breathing: 'Exhale rowing bar upward; inhale lowering down.'
  },
  {
    id: 'lat_pulldown',
    name: 'Lat Pulldown',
    muscle: 'Back',
    secondary: ['Biceps', 'Rear Delts'],
    equipment: 'Cable',
    type: 'hypertrophy',
    videoUrl: 'https://www.youtube-nocookie.com/embed/CAwf7n6Luuc',
    thumbnailUrl: 'https://images.unsplash.com/photo-1583454110551-21f2fa2afe61?w=600&auto=format&fit=crop&q=80',
    instructions: [
      'Sit facing cable machine with thigh pads snug over knees. Grip wide bar outside shoulders.',
      'Arch upper chest slightly towards the ceiling with shoulders pulled down.',
      'Drive elbows down and back to pull bar down to collarbone level.',
      'Allow bar to slowly rise back up to feel a deep lat stretch at top.'
    ],
    formTips: ['Depress shoulder blades before bending elbows to engage lats.'],
    commonMistakes: ['Leaning back 45 degrees and turning into a row'],
    breathing: 'Exhale pulling bar down; inhale returning bar to top.'
  },
  {
    id: 'pullups',
    name: 'Pull-ups / Chin-ups',
    muscle: 'Back',
    secondary: ['Biceps', 'Forearms', 'Core'],
    equipment: 'Bodyweight',
    type: 'strength',
    videoUrl: 'https://www.youtube-nocookie.com/embed/eGo4IYlbE5g',
    thumbnailUrl: 'https://images.unsplash.com/photo-1598971639058-fab3c3109a00?w=600&auto=format&fit=crop&q=80',
    instructions: [
      'Hang from bar with hands slightly wider than shoulders, arms fully extended.',
      'Initiate pull by retracting scapulae downward.',
      'Pull yourself upward until chin clears the bar.',
      'Lower under control to a full dead hang.'
    ],
    formTips: ['Avoid swinging legs or kipping.'],
    commonMistakes: ['Cutting range of motion short at bottom'],
    breathing: 'Exhale on upward pull; inhale descending.'
  },

  // =================== LEGS ===================
  {
    id: 'barbell_squat',
    name: 'Barbell Back Squat',
    muscle: 'Legs',
    secondary: ['Glutes', 'Lower Back', 'Core', 'Hamstrings'],
    equipment: 'Barbell',
    type: 'strength',
    videoUrl: 'https://www.youtube-nocookie.com/embed/bEv6CCg2BC8',
    thumbnailUrl: 'https://images.unsplash.com/photo-1574680096145-d05b474e2155?w=600&auto=format&fit=crop&q=80',
    instructions: [
      'Step under bar resting across upper traps (high bar) or rear delts (low bar).',
      'Unrack, take 2-3 steps back, and set feet shoulder-width with toes angled slightly out.',
      'Break at hips and knees simultaneously, descending until hip crease is below top of knees.',
      'Drive aggressively through mid-foot to stand up, keeping knees tracking over toes.'
    ],
    formTips: ['Keep chest up and brace core as if anticipating a punch.'],
    commonMistakes: ['Knees caving inward (valgus collapse)', 'Heels lifting off ground'],
    breathing: 'Deep diaphragmatic inhale at top; brace throughout descent; exhale rising past sticking point.'
  },
  {
    id: 'leg_press',
    name: 'Leg Press',
    muscle: 'Legs',
    secondary: ['Glutes', 'Quads'],
    equipment: 'Machine',
    type: 'hypertrophy',
    videoUrl: 'https://www.youtube-nocookie.com/embed/IZxyjW7MPJQ',
    thumbnailUrl: 'https://images.unsplash.com/photo-1434682881908-b43d0467b798?w=600&auto=format&fit=crop&q=80',
    instructions: [
      'Sit firmly in leg press machine with hips and lower back pressed against seat pad.',
      'Place feet shoulder-width apart on the sled platform.',
      'Release safety handles and lower the weight until knees form a 90-degree angle.',
      'Press through whole foot to return to start without locking out knees.'
    ],
    formTips: ['Never let lower back round off the seat pad at bottom of movement.'],
    commonMistakes: ['Hyperextending and locking out knees aggressively at top'],
    breathing: 'Inhale lowering sled; exhale pressing up.'
  },
  {
    id: 'romanian_deadlift',
    name: 'Romanian Deadlift (RDL)',
    muscle: 'Legs',
    secondary: ['Hamstrings', 'Glutes', 'Lower Back'],
    equipment: 'Barbell',
    type: 'strength',
    videoUrl: 'https://www.youtube-nocookie.com/embed/JCXUYuzwNrM',
    thumbnailUrl: 'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?w=600&auto=format&fit=crop&q=80',
    instructions: [
      'Hold barbell at hip height with soft knee bend.',
      'Push hips directly backward towards the wall behind you while keeping bar close to legs.',
      'Lower bar until you feel a deep hamstring stretch (usually mid-shin).',
      'Drive hips forward and contract glutes to return to standing.'
    ],
    formTips: ['Think of moving your hips horizontally back and forth rather than bending down.'],
    commonMistakes: ['Squatting the weight instead of hinging hips'],
    breathing: 'Inhale hinging back; exhale snapping hips forward.'
  },

  // =================== SHOULDERS ===================
  {
    id: 'overhead_press',
    name: 'Overhead Barbell Press (OHP)',
    muscle: 'Shoulders',
    secondary: ['Triceps', 'Upper Chest', 'Core'],
    equipment: 'Barbell',
    type: 'strength',
    videoUrl: 'https://www.youtube-nocookie.com/embed/2yjwXTZQDDI',
    thumbnailUrl: 'https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?w=600&auto=format&fit=crop&q=80',
    instructions: [
      'Rest barbell on front deltoids with hands just outside shoulders and forearms vertical.',
      'Squeeze glutes and brace core tightly.',
      'Tilt head back slightly to clear chin, and press bar vertically straight overhead.',
      'Push head forward through window created by arms once bar clears forehead.'
    ],
    formTips: ['Keep glutes locked to prevent excessive lumbar arching.'],
    commonMistakes: ['Bending backward excessively', 'Pressing bar too far in front of head'],
    breathing: 'Inhale and brace before press; exhale as bar reaches full lockout.'
  },
  {
    id: 'lateral_raises',
    name: 'Dumbbell Lateral Raises',
    muscle: 'Shoulders',
    secondary: ['Side Delts'],
    equipment: 'Dumbbell',
    type: 'hypertrophy',
    videoUrl: 'https://www.youtube-nocookie.com/embed/3VcKaXpzqRo',
    thumbnailUrl: 'https://images.unsplash.com/photo-1541534741688-6078c6bfb5c5?w=600&auto=format&fit=crop&q=80',
    instructions: [
      'Stand with dumbbells at sides with a slight forward torso lean (~10 degrees).',
      'Raise dumbbells out to sides leading with your elbows until parallel with ground.',
      'Pause for a half second at the peak of contraction.',
      'Lower slowly over 2-3 seconds resisting the weight.'
    ],
    formTips: ['Think of pouring water from a pitcher at top to isolate lateral head.'],
    commonMistakes: ['Swinging body to throw weights up', 'Shrugging traps up to neck'],
    breathing: 'Exhale raising dumbbells; inhale lowering down.'
  },

  // =================== ARMS ===================
  {
    id: 'barbell_curl',
    name: 'Barbell Bicep Curl',
    muscle: 'Arms',
    secondary: ['Biceps', 'Brachialis', 'Forearms'],
    equipment: 'Barbell',
    type: 'hypertrophy',
    videoUrl: 'https://www.youtube-nocookie.com/embed/kwG2ipFRgfo',
    thumbnailUrl: 'https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?w=600&auto=format&fit=crop&q=80',
    instructions: [
      'Hold barbell shoulder-width with underhand grip, standing upright.',
      'Pin elbows to sides and curl bar upward contracting biceps.',
      'Squeeze hard at top without letting elbows drift forward.',
      'Lower under control to full arm extension.'
    ],
    formTips: ['Keep elbows anchored to torso like hinges.'],
    commonMistakes: ['Swinging lower back to heave weight upward'],
    breathing: 'Exhale curling up; inhale lowering down.'
  },
  {
    id: 'tricep_rope_pushdown',
    name: 'Tricep Rope Pushdowns',
    muscle: 'Arms',
    secondary: ['Triceps Lateral & Medial Head'],
    equipment: 'Cable',
    type: 'hypertrophy',
    videoUrl: 'https://www.youtube-nocookie.com/embed/vB5OHsJ3EME',
    thumbnailUrl: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=600&auto=format&fit=crop&q=80',
    instructions: [
      'Attach rope to high cable pulley. Grip rope with neutral grip, elbows tucked at sides.',
      'Extend arms downward by contracting triceps.',
      'Spread rope handles apart at bottom lockout for maximum tricep peak contraction.',
      'Return up to 90 degrees elbow bend under control.'
    ],
    formTips: ['Spreading the rope at bottom activates the lateral tricep head.'],
    commonMistakes: ['Letting elbows swing forward and backward'],
    breathing: 'Exhale pushing down; inhale returning up.'
  },
  {
    id: 'hammer_curls',
    name: 'Dumbbell Hammer Curls',
    muscle: 'Arms',
    secondary: ['Brachialis', 'Forearms', 'Biceps'],
    equipment: 'Dumbbell',
    type: 'hypertrophy',
    videoUrl: 'https://www.youtube-nocookie.com/embed/zC3nLlEvin4',
    thumbnailUrl: 'https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?w=600&auto=format&fit=crop&q=80',
    instructions: [
      'Stand tall holding a pair of dumbbells at sides with a neutral grip (palms facing inward).',
      'Keeping elbows pinned to ribs, curl dumbbells upward toward anterior shoulders.',
      'Hold the peak squeeze for 1 second to maximize brachialis recruitment.',
      'Slowly lower dumbbells under complete eccentric control back to sides.'
    ],
    formTips: ['Keep wrists locked straight; do not let them curl inward.'],
    commonMistakes: ['Swinging torso or hip thrusting to move heavy weights'],
    breathing: 'Exhale lifting dumbbells; inhale lowering down.'
  },
  {
    id: 'skull_crushers',
    name: 'Lying Triceps Extension (Skull Crushers)',
    muscle: 'Arms',
    secondary: ['Triceps Long Head', 'Forearms'],
    equipment: 'Barbell',
    type: 'hypertrophy',
    videoUrl: 'https://www.youtube-nocookie.com/embed/d_KZxkY_0cM',
    thumbnailUrl: 'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?w=600&auto=format&fit=crop&q=80',
    instructions: [
      'Lie on flat bench gripping EZ bar with close overhand grip, arms vertical over chest.',
      'Slightly angle upper arms back toward head (~10 degrees) to keep tension on triceps.',
      'Hinge only at elbows to lower bar towards forehead or crown of head.',
      'Contract triceps powerfully to extend arms back to start without flaring elbows.'
    ],
    formTips: ['Angling upper arms slightly back prevents tension loss at lockout.'],
    commonMistakes: ['Letting elbows flare wide out to the sides'],
    breathing: 'Inhale lowering to forehead; exhale pressing up.'
  },

  // =================== MORE LEGS ===================
  {
    id: 'leg_extension',
    name: 'Seated Leg Extensions',
    muscle: 'Legs',
    secondary: ['Quadriceps Rectus Femoris'],
    equipment: 'Machine',
    type: 'isolation',
    videoUrl: 'https://www.youtube-nocookie.com/embed/YyvSfVjQeL0',
    thumbnailUrl: 'https://images.unsplash.com/photo-1434682881908-b43d0467b798?w=600&auto=format&fit=crop&q=80',
    instructions: [
      'Adjust back rest so knee joints align with machine pivot axis. Pad rests on lower shins.',
      'Grip side handles to lock pelvis down firmly into seat pad.',
      'Extend legs upward until knees are fully straightened, squeezing quads aggressively at top.',
      'Lower weight slowly through eccentric phase for 2-3 seconds.'
    ],
    formTips: ['Pause at the very top for a 1-second quad contraction peak.'],
    commonMistakes: ['Kicking weights up with jerky momentum', 'Butt lifting off seat'],
    breathing: 'Exhale extending legs; inhale lowering down.'
  },
  {
    id: 'leg_curl',
    name: 'Lying Hamstring Leg Curls',
    muscle: 'Legs',
    secondary: ['Hamstrings', 'Calves'],
    equipment: 'Machine',
    type: 'isolation',
    videoUrl: 'https://www.youtube-nocookie.com/embed/ELOCsoDSmrg',
    thumbnailUrl: 'https://images.unsplash.com/photo-1574680096145-d05b474e2155?w=600&auto=format&fit=crop&q=80',
    instructions: [
      'Lie face down on machine with roller pad positioned just below calf muscles.',
      'Grip front handles and press hips firmly against bench pad to prevent lower back arch.',
      'Curl heels up towards glutes as far as possible, flexing hamstrings tightly.',
      'Slowly return down until knees reach near full extension.'
    ],
    formTips: ['Keep toes pointed slightly forward or dorsiflexed to emphasize hamstrings.'],
    commonMistakes: ['Hips lifting off bench when weights get heavy'],
    breathing: 'Exhale curling heels to glutes; inhale releasing down.'
  },
  {
    id: 'bulgarian_split_squat',
    name: 'Bulgarian Split Squat',
    muscle: 'Legs',
    secondary: ['Glutes', 'Quads', 'Hamstrings', 'Core'],
    equipment: 'Dumbbell',
    type: 'hypertrophy',
    videoUrl: 'https://www.youtube-nocookie.com/embed/2C-uNgKwPLE',
    thumbnailUrl: 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=600&auto=format&fit=crop&q=80',
    instructions: [
      'Stand 2-3 feet in front of a flat bench. Place top of one foot laces-down on bench.',
      'Hold dumbbells at sides with tall torso and braced core.',
      'Descend by bending front knee until front thigh is roughly parallel to floor.',
      'Drive through front heel and mid-foot to stand back up.'
    ],
    formTips: ['Slight forward torso lean targets glutes; upright torso targets quads.'],
    commonMistakes: ['Placing front foot too close to bench (cramps knee joint)'],
    breathing: 'Inhale descending; exhale driving up.'
  },
  {
    id: 'standing_calf_raise',
    name: 'Standing Calf Raises',
    muscle: 'Legs',
    secondary: ['Gastrocnemius', 'Soleus'],
    equipment: 'Machine',
    type: 'hypertrophy',
    videoUrl: 'https://www.youtube-nocookie.com/embed/gwLzBJYoWlI',
    thumbnailUrl: 'https://images.unsplash.com/photo-1541534741688-6078c6bfb5c5?w=600&auto=format&fit=crop&q=80',
    instructions: [
      'Position shoulders under padded levers on calf machine, balls of feet on platform edge.',
      'Lower heels deeply below platform level to get a full calf stretch. Hold stretch for 2 seconds.',
      'Drive upward through big toes onto balls of feet into maximum peak ankle plantarflexion.',
      'Hold top contraction for 1 full second before lowering slowly.'
    ],
    formTips: ['Pausing at bottom eliminates Achilles tendon elastic bounce.'],
    commonMistakes: ['Bouncing rapidly without pausing in stretched position'],
    breathing: 'Exhale rising on toes; inhale sinking heels low.'
  },

  // =================== MORE BACK & SHOULDERS ===================
  {
    id: 'seated_cable_row',
    name: 'Seated Cable Row',
    muscle: 'Back',
    secondary: ['Rhomboids', 'Middle Traps', 'Lats', 'Biceps'],
    equipment: 'Cable',
    type: 'hypertrophy',
    videoUrl: 'https://www.youtube-nocookie.com/embed/GZbfZ033f74',
    thumbnailUrl: 'https://images.unsplash.com/photo-1534367507873-d2d7e24c797f?w=600&auto=format&fit=crop&q=80',
    instructions: [
      'Sit on cable bench with feet on footplates, knees slightly bent (never locked).',
      'Grip V-bar handle with arms extended. Sit upright with chest lifted and shoulders back.',
      'Pull handle back toward belly button, driving elbows backward and pinching shoulder blades.',
      'Pause for 1 second, then slowly let arms extend forward feeling a deep mid-back stretch.'
    ],
    formTips: ['Keep torso steady at ~90 degrees; avoid rocking forward and backward excessively.'],
    commonMistakes: ['Leaning way back to heave weight with lower back momentum'],
    breathing: 'Exhale rowing to abdomen; inhale stretching forward.'
  },
  {
    id: 'face_pulls',
    name: 'Cable Face Pulls',
    muscle: 'Shoulders',
    secondary: ['Rear Delts', 'Rotator Cuff', 'Upper Traps'],
    equipment: 'Cable',
    type: 'hypertrophy',
    videoUrl: 'https://www.youtube-nocookie.com/embed/rep-qVOkqgk',
    thumbnailUrl: 'https://images.unsplash.com/photo-1583454110551-21f2fa2afe61?w=600&auto=format&fit=crop&q=80',
    instructions: [
      'Set pulley to upper chest/eye height with rope attachment. Grip rope with thumbs pointing back.',
      'Step back to tension cable. Pull rope directly toward face while separating hands.',
      'Finish with elbows flared high and hands rotated back beside ears (external shoulder rotation).',
      'Hold for 1 second, then control back to full extension.'
    ],
    formTips: ['External rotation at the end of the pull protects shoulders and activates rear delts.'],
    commonMistakes: ['Pulling downward towards chin like a row', 'Using too much weight'],
    breathing: 'Exhale pulling to face; inhale returning arms.'
  },
  {
    id: 'db_shoulder_press',
    name: 'Seated Dumbbell Shoulder Press',
    muscle: 'Shoulders',
    secondary: ['Front Delts', 'Triceps', 'Upper Chest'],
    equipment: 'Dumbbell',
    type: 'strength',
    videoUrl: 'https://www.youtube-nocookie.com/embed/qEwKCR5JCog',
    thumbnailUrl: 'https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?w=600&auto=format&fit=crop&q=80',
    instructions: [
      'Sit on bench set to 75-85 degree upright angle with dumbbells at shoulder height.',
      'Keep wrists straight above elbows in scapular plane (elbows angled ~30 degrees forward).',
      'Press dumbbells vertically overhead until arms are extended without clanking weights together.',
      'Lower smoothly until dumbbells reach ear/chin level.'
    ],
    formTips: ['Pressing in scapular plane avoids impingement of rotator cuff.'],
    commonMistakes: ['Flaring elbows straight out to sides at 90 degrees', 'Arching lower back off bench'],
    breathing: 'Inhale lowering dumbbells; exhale pressing overhead.'
  },

  // =================== CORE ===================
  {
    id: 'hanging_leg_raise',
    name: 'Hanging Leg Raises',
    muscle: 'Core',
    secondary: ['Abs', 'Hip Flexors', 'Grip'],
    equipment: 'Bodyweight',
    type: 'strength',
    videoUrl: 'https://www.youtube-nocookie.com/embed/hdng3Nm1x_E',
    thumbnailUrl: 'https://images.unsplash.com/photo-1598971639058-fab3c3109a00?w=600&auto=format&fit=crop&q=80',
    instructions: [
      'Hang from pull-up bar with overhand grip and engaged shoulders (do not dead hang loose).',
      'Keeping legs straight (or knees bent for progression), contract abdominals to raise feet to hip height or bar.',
      'Tilt pelvis upward at top of movement to fully engage rectus abdominis.',
      'Slowly lower legs over 2-3 seconds without swinging or using pendulum momentum.'
    ],
    formTips: ['Posterior pelvic tilt at the top is what actually curls and flexes the abdominals.'],
    commonMistakes: ['Swinging legs back and forth using hip momentum instead of abs'],
    breathing: 'Exhale curling legs up; inhale lowering down.'
  },
  {
    id: 'ab_wheel_rollout',
    name: 'Ab Wheel Rollouts',
    muscle: 'Core',
    secondary: ['Rectus Abdominis', 'Lats', 'Serratus'],
    equipment: 'Bodyweight',
    type: 'strength',
    videoUrl: 'https://www.youtube-nocookie.com/embed/rqiTPdK1cWg',
    thumbnailUrl: 'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?w=600&auto=format&fit=crop&q=80',
    instructions: [
      'Kneel on mat holding ab wheel handles directly underneath shoulders with arms locked.',
      'Brace core and tuck tailbone into posterior pelvic tilt (slight round in upper back).',
      'Roll wheel forward smoothly extending hips and arms forward until body is nearly flat.',
      'Pull through lats and contract core tightly to pull wheel back under shoulders.'
    ],
    formTips: ['Never allow lower back to hyperextend or sag toward the ground.'],
    commonMistakes: ['Arching lower back into a swayback, causing lumbar strain'],
    breathing: 'Inhale rolling out; exhale squeezing abs to roll back.'
  },
  {
    id: 'cable_crunch',
    name: 'Kneeling Cable Crunch',
    muscle: 'Core',
    secondary: ['Rectus Abdominis', 'Obliques'],
    equipment: 'Cable',
    type: 'hypertrophy',
    videoUrl: 'https://www.youtube-nocookie.com/embed/ToJeyboSVyw',
    thumbnailUrl: 'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?w=600&auto=format&fit=crop&q=80',
    instructions: [
      'Attach rope to high pulley, kneel facing the stack, and hold rope beside ears.',
      'Keep hips locked above knees and round spine downward, driving elbows toward thighs.',
      'Pause and squeeze abs hard at the bottom of the crunch.',
      'Control the stretch back up without letting hips sit back onto heels.'
    ],
    formTips: ['Think about curling ribs toward pelvis instead of bowing at the hips.'],
    commonMistakes: ['Sitting back onto heels to pull weight with hip flexors'],
    breathing: 'Exhale strongly on crunch down; inhale returning up.'
  },
  {
    id: 'plank_hold',
    name: 'Weighted Forearm Plank',
    muscle: 'Core',
    secondary: ['Transverse Abdominis', 'Obliques', 'Glutes', 'Shoulders'],
    equipment: 'Bodyweight',
    type: 'strength',
    videoUrl: 'https://www.youtube-nocookie.com/embed/pSHjTRCQxIw',
    thumbnailUrl: 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=600&auto=format&fit=crop&q=80',
    instructions: [
      'Position forearms flat beneath shoulders and step feet back into a straight line.',
      'Squeeze glutes, brace abs hard, and lightly tuck pelvis (neutral lower back).',
      'Track seconds or reps as quality holds (e.g., 30-60s).',
      'Stop the set when hips sag or shoulders shrug toward ears.'
    ],
    formTips: ['Pull elbows gently toward toes isometrically to double ab tension.'],
    commonMistakes: ['Letting lower back arch or hiking hips high into a pike'],
    breathing: 'Steady controlled nasal breaths while keeping abs braced.'
  },

  // =================== CARDIO & CONDITIONING ===================
  {
    id: 'incline_treadmill_walk',
    name: 'Incline Treadmill Walk (12-3-30)',
    muscle: 'Cardio',
    secondary: ['Glutes', 'Calves', 'Hamstrings'],
    equipment: 'Machine',
    type: 'cardio',
    videoUrl: 'https://www.youtube-nocookie.com/embed/8mK3bY4v2nE',
    thumbnailUrl: 'https://images.unsplash.com/photo-1538805060514-97d9cc17730c?w=600&auto=format&fit=crop&q=80',
    instructions: [
      'Set treadmill incline between 8% and 12% at a brisk walking pace (4.5-5.5 km/h).',
      'Walk tall without leaning on the handrails to maximize glute and calorie output.',
      'Maintain Zone 2 steady heart rate (can speak short sentences) for 20-35 minutes.',
      'Finish with a 2-minute flat cooldown walk.'
    ],
    formTips: ['Shorten stride slightly uphill and drive cleanly through the glutes.'],
    commonMistakes: ['Holding the front console rails (cuts calorie burn significantly)'],
    breathing: 'Rhythmic steady nasal or nose-in mouth-out breathing.'
  },
  {
    id: 'rowing_machine',
    name: 'Ergometer Rowing Machine',
    muscle: 'Cardio',
    secondary: ['Back', 'Quads', 'Glutes', 'Arms'],
    equipment: 'Machine',
    type: 'cardio',
    videoUrl: 'https://www.youtube-nocookie.com/embed/zQ82RYIFLN8',
    thumbnailUrl: 'https://images.unsplash.com/photo-1519505907962-0a6cb0167c73?w=600&auto=format&fit=crop&q=80',
    instructions: [
      'Strap feet securely and set damper between 4 and 6 for balanced resistance.',
      'Drive powerfully with legs first, then hinge torso back slightly, then pull handle to lower ribs.',
      'Recover in reverse order: arms extend, torso hinges forward, knees bend.',
      'Log intervals (e.g., 500m repeats) or steady-state aerobic blocks.'
    ],
    formTips: ['Aim for roughly 60% leg drive, 20% hinge, and 20% arm finish.'],
    commonMistakes: ['Pulling with arms too early before legs finish extending'],
    breathing: 'Exhale forcefully through drive; inhale on controlled recovery.'
  },
  {
    id: 'jump_rope',
    name: 'Jump Rope Conditioning',
    muscle: 'Cardio',
    secondary: ['Calves', 'Shoulders', 'Core'],
    equipment: 'Bodyweight',
    type: 'cardio',
    videoUrl: 'https://www.youtube-nocookie.com/embed/FJmRQ5iTXKE',
    thumbnailUrl: 'https://images.unsplash.com/photo-1599058917212-d750089bc07e?w=600&auto=format&fit=crop&q=80',
    instructions: [
      'Keep elbows tucked near ribs and rotate the rope cleanly using wrists, not arms.',
      'Jump just 2-4 cm off the ground on the balls of the feet with soft knees.',
      'Alternate 60-90 second active rounds with 30 seconds rest.',
      'Use boxer step or alternating foot hops once basic rhythm feels smooth.'
    ],
    formTips: ['Low crisp hops protect calves and keep cadence sustainable.'],
    commonMistakes: ['Swinging entire arms wide or jumping way too high'],
    breathing: 'Light rhythmic breathing synced with your jump cadence.'
  },

  // =================== EXPANDED LIBRARY (v2.0.0: 32 -> 50) ===================
  {
    id: 'decline_db_press',
    name: 'Decline Dumbbell Press',
    muscle: 'Chest',
    secondary: ['Triceps', 'Front Delts'],
    equipment: 'Dumbbell',
    type: 'hypertrophy',
    videoUrl: '',
    thumbnailUrl: 'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?w=600&auto=format&fit=crop&q=80',
    instructions: [
      'Secure legs on a slight decline bench and bring dumbbells over your lower chest.',
      'Lower elbows under control to roughly 45 degrees until dumbbells graze lower chest line.',
      'Press up and slightly inward without banging the bells together.'
    ],
    formTips: ['Keep shoulder blades tucked down to protect the shoulder joint.'],
    commonMistakes: ['Bouncing at the bottom or using a steep decline'],
    breathing: 'Inhale lowering; exhale pressing upward.'
  },
  {
    id: 'machine_chest_press',
    name: 'Machine Chest Press',
    muscle: 'Chest',
    secondary: ['Triceps', 'Front Delts'],
    equipment: 'Machine',
    type: 'hypertrophy',
    videoUrl: '',
    thumbnailUrl: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=600&auto=format&fit=crop&q=80',
    instructions: [
      'Adjust the seat so handles align with mid-chest.',
      'Keep upper back glued to the pad and drive handles forward until just shy of lockout.',
      'Return slowly for a deep chest stretch before the next rep.'
    ],
    formTips: ['Great finisher after free-weight presses for safe fatigue work.'],
    commonMistakes: ['Letting shoulders round forward off the pad'],
    breathing: 'Exhale pressing out; inhale returning.'
  },
  {
    id: 'dumbbell_flyes',
    name: 'Flat Dumbbell Flyes',
    muscle: 'Chest',
    secondary: ['Front Delts'],
    equipment: 'Dumbbell',
    type: 'hypertrophy',
    videoUrl: '',
    thumbnailUrl: 'https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?w=600&auto=format&fit=crop&q=80',
    instructions: [
      'Lie flat with dumbbells pressed over chest and elbows softly bent.',
      'Open arms wide in a hug arc until you feel a comfortable chest stretch.',
      'Squeeze chest to bring dumbbells back over center.'
    ],
    formTips: ['Stop the stretch at chest height if shoulders feel tight.'],
    commonMistakes: ['Dropping too deep with heavy weights'],
    breathing: 'Inhale opening wide; exhale squeezing up.'
  },
  {
    id: 'single_arm_db_row',
    name: 'Single-Arm Dumbbell Row',
    muscle: 'Back',
    secondary: ['Biceps', 'Rear Delts'],
    equipment: 'Dumbbell',
    type: 'hypertrophy',
    videoUrl: '',
    thumbnailUrl: 'https://images.unsplash.com/photo-1534367507873-d2d7e24c797f?w=600&auto=format&fit=crop&q=80',
    instructions: [
      'Brace one hand and knee on a flat bench with spine neutral.',
      'Pull dumbbell in an arc toward your hip pocket rather than straight up.',
      'Lower to a full shoulder-blade stretch before repeating.'
    ],
    formTips: ['Focus on driving the elbow back to activate the lats fully.'],
    commonMistakes: ['Twisting torso open to heave the dumbbell'],
    breathing: 'Exhale rowing to hip; inhale lowering.'
  },
  {
    id: 'tbar_row',
    name: 'T-Bar Row',
    muscle: 'Back',
    secondary: ['Rhomboids', 'Biceps', 'Lower Back'],
    equipment: 'Barbell',
    type: 'strength',
    videoUrl: '',
    thumbnailUrl: 'https://images.unsplash.com/photo-1583454110551-21f2fa2afe61?w=600&auto=format&fit=crop&q=80',
    instructions: [
      'Straddle the bar, hinge hips back with a flat spine, and grip the handle tightly.',
      'Row handle up toward your mid-torso while squeezing shoulder blades together.',
      'Pause briefly at top and lower under control.'
    ],
    formTips: ['Use smaller plates (10/15 kg) for a fuller range of motion.'],
    commonMistakes: ['Standing too upright and shrugging'],
    breathing: 'Exhale pulling; inhale lowering.'
  },
  {
    id: 'straight_arm_pulldown',
    name: 'Straight-Arm Lat Pulldown',
    muscle: 'Back',
    secondary: ['Triceps', 'Core'],
    equipment: 'Cable',
    type: 'hypertrophy',
    videoUrl: '',
    thumbnailUrl: 'https://images.unsplash.com/photo-1583454110551-21f2fa2afe61?w=600&auto=format&fit=crop&q=80',
    instructions: [
      'Stand facing a high pulley with slight hip hinge and soft locked elbows.',
      'Sweep the bar or rope down in an arc to your thighs while bracing abs.',
      'Control the return overhead until you feel a lat stretch.'
    ],
    formTips: ['Keep chest proud and avoid turning it into a tricep pressdown.'],
    commonMistakes: ['Rocking torso backward for momentum'],
    breathing: 'Exhale pulling down; inhale rising.'
  },
  {
    id: 'goblet_squat',
    name: 'Goblet Squat',
    muscle: 'Legs',
    secondary: ['Glutes', 'Core'],
    equipment: 'Dumbbell',
    type: 'hypertrophy',
    videoUrl: '',
    thumbnailUrl: 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=600&auto=format&fit=crop&q=80',
    instructions: [
      'Hold one dumbbell vertically tight against your chest with elbows tucked.',
      'Squat between your hips with flat feet and upright torso.',
      'Drive through mid-foot back to standing.'
    ],
    formTips: ['Heels slightly elevated on small plates hits quads extra hard.'],
    commonMistakes: ['Collapsing knees inward on the ascent'],
    breathing: 'Inhale descending; exhale driving up.'
  },
  {
    id: 'walking_lunges',
    name: 'Walking Lunges',
    muscle: 'Legs',
    secondary: ['Glutes', 'Hamstrings', 'Core'],
    equipment: 'Dumbbell',
    type: 'hypertrophy',
    videoUrl: '',
    thumbnailUrl: 'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?w=600&auto=format&fit=crop&q=80',
    instructions: [
      'Hold dumbbells at sides and step forward softly.',
      'Lower back knee toward the floor while keeping front shin mostly vertical.',
      'Drive off the front heel directly into the next step.'
    ],
    formTips: ['Slightly longer stride shifts work toward glutes; shorter hits quads.'],
    commonMistakes: ['Slamming back knee into the floor'],
    breathing: 'Inhale stepping down; exhale rising forward.'
  },
  {
    id: 'hip_thrust',
    name: 'Barbell Hip Thrust',
    muscle: 'Legs',
    secondary: ['Glutes', 'Hamstrings', 'Core'],
    equipment: 'Barbell',
    type: 'strength',
    videoUrl: '',
    thumbnailUrl: 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=600&auto=format&fit=crop&q=80',
    instructions: [
      'Rest upper back across a bench with padded barbell across hips.',
      'Plant shins vertical at the top and drive hips upward squeezing glutes hard.',
      'Hold 1 second at top with chin tucked, then lower with control.'
    ],
    formTips: ['Keep ribs slightly down to avoid arching lower back.'],
    commonMistakes: ['Overextending lumbar spine instead of squeezing glutes'],
    breathing: 'Exhale locking out hips; inhale lowering.'
  },
  {
    id: 'seated_calf_raise',
    name: 'Seated Calf Raise',
    muscle: 'Legs',
    secondary: ['Calves'],
    equipment: 'Machine',
    type: 'hypertrophy',
    videoUrl: '',
    thumbnailUrl: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=600&auto=format&fit=crop&q=80',
    instructions: [
      'Position knees snug beneath pad with balls of feet on edge.',
      'Lower heels slowly into a deep 2-second stretch.',
      'Press up onto big toes and pause 1 second at top.'
    ],
    formTips: ['Full stretch + pause beats bouncing fast reps every time.'],
    commonMistakes: ['Short bouncy half-reps'],
    breathing: 'Exhale rising; inhale stretching down.'
  },
  {
    id: 'arnold_press',
    name: 'Arnold Dumbbell Press',
    muscle: 'Shoulders',
    secondary: ['Triceps', 'Upper Chest'],
    equipment: 'Dumbbell',
    type: 'hypertrophy',
    videoUrl: '',
    thumbnailUrl: 'https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?w=600&auto=format&fit=crop&q=80',
    instructions: [
      'Start with dumbbells in front of face, palms facing you.',
      'Rotate palms outward smoothly while pressing dumbbells overhead.',
      'Reverse the rotation cleanly on the way back down.'
    ],
    formTips: ['Go slightly lighter than regular shoulder press and savor the smooth rotation.'],
    commonMistakes: ['Flaring lower back backward at lockout'],
    breathing: 'Exhale pressing overhead; inhale lowering.'
  },
  {
    id: 'cable_lateral_raise',
    name: 'Cable Lateral Raise',
    muscle: 'Shoulders',
    secondary: ['Traps'],
    equipment: 'Cable',
    type: 'hypertrophy',
    videoUrl: '',
    thumbnailUrl: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=600&auto=format&fit=crop&q=80',
    instructions: [
      'Set cable low beside your opposite hip and hold with a soft elbow bend.',
      'Sweep arm outward and slightly forward to shoulder height.',
      'Control the descent back across your body keeping constant tension.'
    ],
    formTips: ['Lead with your elbow and think "push the wall away".'],
    commonMistakes: ['Shrugging trap up toward ear'],
    breathing: 'Exhale lifting out; inhale lowering.'
  },
  {
    id: 'rear_delt_fly',
    name: 'Rear Delt Dumbbell Fly',
    muscle: 'Shoulders',
    secondary: ['Rhomboids', 'Back'],
    equipment: 'Dumbbell',
    type: 'hypertrophy',
    videoUrl: '',
    thumbnailUrl: 'https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?w=600&auto=format&fit=crop&q=80',
    instructions: [
      'Hinge forward near parallel or lie chest-down on an incline bench.',
      'Raise light dumbbells wide with elbows slightly bent until level with shoulders.',
      'Pause briefly and lower smoothly.'
    ],
    formTips: ['Use light weight — rear delts respond best to crisp control.'],
    commonMistakes: ['Turning it into a heavy back row'],
    breathing: 'Exhale sweeping out; inhale lowering.'
  },
  {
    id: 'incline_db_curl',
    name: 'Incline Dumbbell Curl',
    muscle: 'Arms',
    secondary: ['Forearms'],
    equipment: 'Dumbbell',
    type: 'hypertrophy',
    videoUrl: '',
    thumbnailUrl: 'https://images.unsplash.com/photo-1583454110551-21f2fa2afe61?w=600&auto=format&fit=crop&q=80',
    instructions: [
      'Sit back on a 45° incline bench with arms hanging straight behind torso.',
      'Keep elbows pinned down and curl dumbbells up with palms turned forward.',
      'Lower completely for a full long-head bicep stretch.'
    ],
    formTips: ['Avoid letting elbows drift forward during the curl.'],
    commonMistakes: ['Swinging shoulders forward off the bench'],
    breathing: 'Exhale curling up; inhale lowering.'
  },
  {
    id: 'overhead_tricep_ext',
    name: 'Overhead Tricep Extension',
    muscle: 'Arms',
    secondary: ['Shoulders'],
    equipment: 'Cable',
    type: 'hypertrophy',
    videoUrl: '',
    thumbnailUrl: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=600&auto=format&fit=crop&q=80',
    instructions: [
      'Face away from a cable rope set at hip/shoulder height in a staggered stance.',
      'Extend elbows cleanly overhead keeping upper arms close beside ears.',
      'Let forearms travel behind head for a deep tricep stretch.'
    ],
    formTips: ['Keep ribs tucked so your core stabilizes rather than lower back arching.'],
    commonMistakes: ['Flaring elbows wide out to sides'],
    breathing: 'Exhale extending; inhale bending back.'
  },
  {
    id: 'preacher_curl',
    name: 'Preacher Curl',
    muscle: 'Arms',
    secondary: ['Forearms'],
    equipment: 'Barbell',
    type: 'hypertrophy',
    videoUrl: '',
    thumbnailUrl: 'https://images.unsplash.com/photo-1583454110551-21f2fa2afe61?w=600&auto=format&fit=crop&q=80',
    instructions: [
      'Rest backs of upper arms snugly over the preacher pad.',
      'Lower EZ-bar slowly until arms are nearly extended under control.',
      'Curl smoothly up pausing just before vertical.'
    ],
    formTips: ['Slow lowering removes momentum for laser-sharp bicep tension.'],
    commonMistakes: ['Snapping elbows fully open with heavy weight'],
    breathing: 'Exhale curling; inhale lowering slowly.'
  },
  {
    id: 'russian_twist',
    name: 'Russian Twists',
    muscle: 'Core',
    secondary: ['Obliques', 'Hip Flexors'],
    equipment: 'Bodyweight',
    type: 'endurance',
    videoUrl: '',
    thumbnailUrl: 'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?w=600&auto=format&fit=crop&q=80',
    instructions: [
      'Sit leaning back around 45° with braced core and heels down or lightly hovering.',
      'Rotate torso smoothly side to side tapping the floor or weight beside each hip.',
      'Focus on turning shoulders, not just waving your hands.'
    ],
    formTips: ['Move deliberately so obliques do the work without jerking the lower back.'],
    commonMistakes: ['Rounding spine heavily or moving too fast'],
    breathing: 'Steady rhythmic breaths with core braced.'
  },
  {
    id: 'side_plank',
    name: 'Side Plank Hold',
    muscle: 'Core',
    secondary: ['Obliques', 'Shoulders', 'Glutes'],
    equipment: 'Bodyweight',
    type: 'endurance',
    videoUrl: '',
    thumbnailUrl: 'https://images.unsplash.com/photo-1598971639058-fab3c3109a00?w=600&auto=format&fit=crop&q=80',
    instructions: [
      'Lie on one side propped on forearm with elbow directly under shoulder.',
      'Lift hips into a straight line from ankles through head.',
      'Hold 30–45 seconds each side without letting hips sag.'
    ],
    formTips: ['Drive forearm into the floor to keep the shoulder stable and strong.'],
    commonMistakes: ['Dropping hips or rolling chest forward'],
    breathing: 'Calm steady breaths while squeezing core and glutes.'
  }
];

export const PRESET_ROUTINES = [
  {
    id: 'ppl_push',
    name: 'Push (Chest, Shoulders & Triceps)',
    category: 'Push Pull Legs',
    description: 'Hypertrophy and strength focus for anterior pressing muscles.',
    exercises: [
      { exerciseId: 'bench_press', targetSets: 4, targetReps: '6-8', defaultRest: 90 },
      { exerciseId: 'incline_db_press', targetSets: 3, targetReps: '8-10', defaultRest: 75 },
      { exerciseId: 'overhead_press', targetSets: 3, targetReps: '8-10', defaultRest: 75 },
      { exerciseId: 'lateral_raises', targetSets: 4, targetReps: '12-15', defaultRest: 60 },
      { exerciseId: 'tricep_rope_pushdown', targetSets: 3, targetReps: '10-12', defaultRest: 60 },
      { exerciseId: 'dips_chest', targetSets: 3, targetReps: '8-10', defaultRest: 75 },
      { exerciseId: 'cable_crossover', targetSets: 3, targetReps: '12-15', defaultRest: 60 }
    ]
  },
  {
    id: 'ppl_pull',
    name: 'Pull (Back, Rear Delts & Biceps)',
    category: 'Push Pull Legs',
    description: 'Back thickness, width, and arm sculpting session.',
    exercises: [
      { exerciseId: 'deadlift', targetSets: 3, targetReps: '5', defaultRest: 120 },
      { exerciseId: 'lat_pulldown', targetSets: 4, targetReps: '8-10', defaultRest: 75 },
      { exerciseId: 'barbell_row', targetSets: 3, targetReps: '8-10', defaultRest: 75 },
      { exerciseId: 'pullups', targetSets: 3, targetReps: '8', defaultRest: 75 },
      { exerciseId: 'barbell_curl', targetSets: 3, targetReps: '10-12', defaultRest: 60 }
    ]
  },
  {
    id: 'ppl_legs',
    name: 'Legs & Core Domination',
    category: 'Push Pull Legs',
    description: 'Heavy quad, hamstring, glute, and weighted core development.',
    exercises: [
      { exerciseId: 'barbell_squat', targetSets: 4, targetReps: '6-8', defaultRest: 120 },
      { exerciseId: 'romanian_deadlift', targetSets: 3, targetReps: '8-10', defaultRest: 90 },
      { exerciseId: 'leg_press', targetSets: 3, targetReps: '10-12', defaultRest: 75 },
      { exerciseId: 'leg_curl', targetSets: 3, targetReps: '10-12', defaultRest: 60 },
      { exerciseId: 'hanging_leg_raise', targetSets: 3, targetReps: '12-15', defaultRest: 60 }
    ]
  },
  {
    id: 'upper_power',
    name: 'Upper Body Power',
    category: 'Upper / Lower',
    description: 'Balanced compound chest, back, shoulder, and arm strength session.',
    exercises: [
      { exerciseId: 'bench_press', targetSets: 4, targetReps: '6-8', defaultRest: 90 },
      { exerciseId: 'barbell_row', targetSets: 4, targetReps: '8-10', defaultRest: 75 },
      { exerciseId: 'db_shoulder_press', targetSets: 3, targetReps: '8-10', defaultRest: 75 },
      { exerciseId: 'face_pulls', targetSets: 3, targetReps: '12-15', defaultRest: 60 },
      { exerciseId: 'hammer_curls', targetSets: 3, targetReps: '10-12', defaultRest: 60 },
      { exerciseId: 'tricep_rope_pushdown', targetSets: 3, targetReps: '10-12', defaultRest: 60 }
    ]
  },
  {
    id: 'core_cardio',
    name: 'Core & Cardio Conditioning',
    category: 'Conditioning',
    description: 'Fat-burning aerobic work paired with weighted ab stability.',
    exercises: [
      { exerciseId: 'incline_treadmill_walk', targetSets: 1, targetReps: '25-30m', defaultRest: 60 },
      { exerciseId: 'rowing_machine', targetSets: 3, targetReps: '500m', defaultRest: 90 },
      { exerciseId: 'jump_rope', targetSets: 3, targetReps: '60-90s', defaultRest: 45 },
      { exerciseId: 'cable_crunch', targetSets: 3, targetReps: '12-15', defaultRest: 60 },
      { exerciseId: 'plank_hold', targetSets: 3, targetReps: '45-60s', defaultRest: 45 }
    ]
  }
];

export const INITIAL_USER_PROFILE = {
  name: 'Athlete 1',
  streak: 12,
  currentWeightKg: 61.0,
  weightChangeKg: 1.2,
  muscleMassKg: 54.5,
  bodyFatPercent: 14.2,
  bodyFatChangePercent: -0.8,
  targetWeightKg: 65.0,
  startingWeightKg: 59.8,
  heightCm: 175,
  unitSystem: 'metric',
  dailyCalorieGoal: 2800,
  dailyProteinGoal: 160,
  dailyCarbsGoal: 320,
  dailyFatGoal: 90,
  dailyWaterGoalMl: 3500
};
