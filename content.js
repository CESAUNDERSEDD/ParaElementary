// ParaElementary: everything a trainer would edit lives in this file.
// Scores run 1 (off track) to 4 (best practice). "ref" is a handbook section.

window.GRADES = [
  { id: 'prek', sign: 'Pre-K', name: 'Pre-Kindergarten' },
  { id: 'k', sign: 'K', name: 'Kindergarten' },
  { id: 'g1', sign: '1', name: 'First grade' },
  { id: 'g2', sign: '2', name: 'Second grade' },
  { id: 'g3', sign: '3', name: 'Third grade' },
  { id: 'g4', sign: '4', name: 'Fourth grade' },
  { id: 'g5', sign: '5', name: 'Fifth grade' }
];

window.KINDER = {
  motto: 'We try it on our own first', wall: '#fbe6b4', trim: '#2f6db5',
  stations: [
    { id: 'arrival', name: 'Arrival', kid: 'Ana', prop: 'cubby', cost: 0,
      say: ['“Backpack goes on your hook.”', 'You point to her hook.', 'She checks the picture on her cubby.'] },
    { id: 'circle', name: 'Circle time', kid: 'Theo', prop: 'rug', cost: 12,
      say: ['“Find your spot on the rug.”', 'You tap his rug spot.', 'He looks at the circle-time picture.'],
      check: { ref: '7.3', q: 'The teacher asks Theo what day it is. He looks at the calendar and says nothing. What do you do first?',
        o: ['Whisper the answer so he can join in', 'Pause and give him time to process', 'Point to the right day on the calendar'], a: 1,
        fb: 'Theo may be working it out. Pause before you prompt, then use the lightest prompt that helps.' } },
    { id: 'work', name: 'Work system', kid: 'Mateo', prop: 'bins', cost: 20,
      say: ['“First bin, then next bin.”', 'You point to the first bin.', 'He follows the 1-2-3 strip.'],
      check: { ref: '10.3', q: 'Mateo is doing his sorting bins alone, slowly, with two mistakes so far. What is your job right now?',
        o: ['Fix the two mistakes so the work is right', 'Sit beside him and talk him through each bin', 'Let him work unless he needs you'], a: 2,
        fb: 'The goal of a work system is independence, not a perfect tray. Tell the teacher which items he missed so it can be retaught.' } },
    { id: 'snack', name: 'Snack', kid: 'Priya', prop: 'snack', cost: 28,
      say: ['“What would you like?”', 'You gesture to her talker.', 'She sees her choices on the screen.'],
      check: { ref: '12.2', q: 'Priya uses an AAC device. It is across the room, and she is reaching toward the crackers. What do you do?',
        o: ['Bring her device within reach so she can ask', 'Hand her the crackers, since it is clear what she wants', 'Tell the group, “Priya wants crackers, please”'], a: 0,
        fb: 'Her device is her voice, so it needs to be where she is. Reaching is communication too: honor it, and avoid speaking for her when she can speak for herself.' } },
    { id: 'cleanup', name: 'Clean-up', kid: 'Leo', prop: 'blocks', cost: 36,
      say: ['“Blocks go in the bin.”', 'You point to the bin.', 'He checks the clean-up picture.'],
      check: { ref: '14.2', q: 'Clean-up is in five minutes, and Leo finds stopping hard. What helps most?',
        o: ['Let him keep building while the others clean up', 'Start cleaning up his blocks to show him it is time', 'Show his schedule now and allow time'], a: 2,
        fb: 'Clear cues, familiar routines and processing time make a transition predictable. Surprises make it harder.' } },
    { id: 'story', name: 'Story group', kid: 'Mia', prop: 'book', cost: 44,
      say: ['“Turn the page with me.”', 'You point to the picture.', 'She follows the story cards.'],
      check: { ref: '3.7', q: 'The story looks too hard for Mia. You know an easier book on the same topic. What do you do?',
        o: ['Tell the teacher what you are seeing', 'Swap in the easier book so she can succeed today', 'Skip the hard pages and keep the group moving'], a: 0,
        fb: 'Choosing and changing instruction belongs to the teacher. What you noticed is valuable, so share it.' } },
    { id: 'recess', name: 'Recess', kid: 'Sam', prop: 'tree', cost: 52,
      say: ['“Ask if you can play.”', 'You nod toward the game.', 'He looks at his play card.'],
      check: { ref: '14.1', q: 'It is recess, and your students are spread across the playground. Where should you be?',
        o: ['On the bench by the door, where students can find you', 'Moving around, with everyone in view', 'Next to one student for the whole recess'], a: 1,
        fb: 'Active supervision means watching, moving and getting there early. Recess is part of the instructional day.' } },
    { id: 'dismissal', name: 'Dismissal', kid: 'Zoe', prop: 'bus', cost: 60,
      say: ['“Coat, folder, backpack.”', 'You point to her folder.', 'She checks her going-home strip.'],
      check: { ref: '4.2', q: 'At pickup, a parent you like asks, “What was going on with that little boy today?” What do you say?',
        o: ['“He had a hard day, but he is doing better now.”', '“I can’t talk about other students.”', '“You could ask his mom. She is right over there.”'], a: 1,
        fb: 'Even a kind, vague answer shares another child’s private information. For instructional updates about her own child, point her to the teacher.' } }
  ],

  scenarios: [
    { id: 'mateo', after: 3, who: 'kid', kid: 'Mateo', mood: 'upset',
      alert: 'Mateo is under the table', title: 'Mateo is under the table',
      intro: 'The timer rang before Mateo finished his tower. Now he is under the table, yelling and kicking blocks. Eighteen other children are watching you.',
      qs: [
        { tag: 'De-escalation', ref: '9.4', q: 'What do you do in the first minute?', o: [
          { s: 4, t: 'Stay calm, clear some space around him, and say very little.', f: 'You lowered the demands and kept everyone safe. A child this upset can’t take in many words, and your calm is the support.' },
          { s: 3, t: 'Kneel nearby and ask him gently what is wrong and what would help.', f: 'Your tone is right, but questions are still demands. Go quiet first and save the conversation for when he is calm.' },
          { s: 2, t: 'Tell him he can have five more minutes if he comes out now.', f: 'It might work today, but bargaining isn’t in his plan and it changes what the timer means tomorrow.' },
          { s: 1, t: 'Take his arm and guide him out so the rest of the class can move on.', f: 'Moving an upset child by the arm can escalate things and hurt someone. Physical support is only for safety or access, and must follow his plan and your training.' } ] },
        { tag: 'Following the plan', ref: '9.3', q: 'His behavior plan says to show the First–Then board and offer the calm corner. Another adult whispers, “Just give him a sticker. It always works.”', o: [
          { s: 4, t: 'Use the board and calm corner, and tell the teacher about the sticker idea.', f: 'You followed the plan as written and sent the idea to the person who can change it. That is fidelity and teamwork.' },
          { s: 3, t: 'Use the board and the calm corner, and leave the sticker comment alone.', f: 'Mateo got the right support. One more step: if another adult is using stickers, his teacher needs to know.' },
          { s: 2, t: 'Try the sticker first, then go to the board and calm corner if it doesn’t work.', f: 'The plan comes first. Mixing in other strategies makes it impossible to tell what is helping him.' },
          { s: 1, t: 'Give him the sticker, since your co-worker has known him longer than you have.', f: 'This rewards the moment and skips the plan. Strategies that aren’t in the plan need team approval.' } ] },
        { tag: 'Documentation', ref: '13.2', q: 'Mateo is calm and back with the group. The teacher asks you to write down what happened. Which note do you hand in?', o: [
          { s: 4, t: '“10:42, timer rang. Under table, yelling, kicking blocks. Board shown. Calm 10:47.”', f: 'Times, actions and supports, with no opinions. The team can learn from this.' },
          { s: 3, t: '“Upset at clean-up. Yelled and kicked blocks for a few minutes. Used the board and he calmed down.”', f: 'Factual, but thin. Times and what happened just before would help the team see a pattern.' },
          { s: 2, t: '“Mateo had a big meltdown because he hates cleaning up, but he was fine later on.”', f: '“Hates” and “because” are guesses. Write what you saw and heard, and let the team work out why.' },
          { s: 1, t: '“Mateo was being difficult again and disrupted the whole class at clean-up time.”', f: 'This is a judgment about a child, not a record of events. Notes must be factual, objective and respectful.' } ] } ] },

    { id: 'principal', after: 5, who: 'principal', alert: 'The principal just walked in', title: 'A special assignment',
      intro: '“Good morning! I’m short a para in the MI-A room. Could you cover for thirty minutes, starting now?” You are in the middle of helping Priya with snack.',
      qs: [
        { tag: 'Flexibility', ref: '4.5', q: 'What do you do?', o: [
          { s: 4, t: 'Say yes, tell your teacher, and hand off Priya before you go.', f: 'You were flexible and nobody lost support. A ten-second handoff keeps students safe.' },
          { s: 3, t: 'Say yes, finish snack with Priya, then head over when she is done.', f: 'Priya is looked after, but another room is waiting without cover, and your teacher doesn’t know you are leaving.' },
          { s: 2, t: 'Say yes and go straight there, since the principal asked you.', f: 'Great attitude, but Priya’s support just walked out the door. Tell the teacher first.' },
          { s: 1, t: 'Explain that you are Priya’s para, so someone else will need to cover it.', f: 'No para “owns” a student. Assignments follow student need, and that can change during the day.' } ] },
        { tag: 'Honoring communication', ref: '12.1', q: 'In the MI-A room, a student you have never met pulls your sleeve toward the sink. He isn’t speaking. What now?', o: [
          { s: 4, t: 'Respond to him, and ask the teacher how he communicates.', f: 'You treated the pull as communication and went to the person who knows his plan. That is how to walk into a new room.' },
          { s: 3, t: 'Go with him to the sink and see what he wants to show you.', f: 'You honored his message. Check with the teacher too, because you don’t yet know his safety needs or his plan.' },
          { s: 2, t: 'Say, “Use your words, please,” and wait patiently for him to answer you.', f: 'He already told you something. Every form of communication counts, and speech may not be his.' },
          { s: 1, t: 'Move your arm away and steer him back to his seat.', f: 'His message was missed, and he was moved without a reason. Pulling your sleeve may be the clearest way he has to ask.' } ] },
        { tag: 'Role boundaries', ref: '17.8', q: 'On your way back, the principal says, “Priya’s mom called. She wants to know if Priya still needs her extra support. You see her every day. Could you call her back?”', o: [
          { s: 4, t: 'Offer to pass your observations to the case manager to make the call.', f: 'Questions about services go to the case manager. Your daily observations make that call better.' },
          { s: 3, t: 'Say that you would rather not, and suggest the teacher calls instead.', f: 'You held the boundary. The best contact is the case manager, and your observations are worth passing on.' },
          { s: 2, t: 'Call, but only talk about the good things you see every day.', f: 'Even good news can sound like a decision about services. This call belongs to the case manager.' },
          { s: 1, t: 'Call and tell her that Priya is doing so well she may not need it for long.', f: 'That is a programming decision, and it belongs to the IEP team. A para saying it could mislead the family.' } ] } ] },

    { id: 'leo', after: 7, who: 'kid', kid: 'Leo', mood: 'worried',
      alert: 'Leo is heading for the gate', title: 'Leo and the gate',
      intro: 'Leo has Dedicated Adult Support. At recess he is digging in the sand with two classmates. It is the first time he has joined a game on his own.',
      qs: [
        { tag: 'Fading support', ref: '11.4', q: 'You are his assigned adult. Where do you go?', o: [
          { s: 4, t: 'Step back to where you can see him and still reach him quickly.', f: 'He keeps his friends and his safety. Fading proximity is part of the job when he is doing well.' },
          { s: 3, t: 'Stay an arm’s length away, but keep quiet and don’t join in.', f: 'You kept quiet, which helps. An adult standing that close still changes how children play, so try a few more steps back.' },
          { s: 2, t: 'Sit in the sand and help the three of them play together.', f: 'It is warm, but the game becomes yours. He was already doing this without you.' },
          { s: 1, t: 'Use the time to help other students, since he is happy and busy with friends.', f: 'Leo has this support for a reason. Fading means stepping back, not stepping away, and changes to it belong to the team.' } ] },
        { tag: 'Safety', ref: '17.6', q: 'A siren sounds. Leo jumps up and runs toward the open gate by the parking lot. What do you do?', o: [
          { s: 4, t: 'Go after him now, keep him in sight, and call for support as you move.', f: 'You acted at once and got help coming. Follow his safety plan and your training for what happens when you reach him.' },
          { s: 3, t: 'Run after him, and let the others know once he is safe.', f: 'Moving first is right. Call out as you go, so someone can help at the gate and watch the students you left.' },
          { s: 2, t: 'Call his name loudly from where you are and tell him to stop.', f: 'A frightened child may not be able to respond to his name. Close the distance while you call for help.' },
          { s: 1, t: 'Go inside and get the teacher, who knows his safety plan better than you do.', f: 'You would lose sight of him at the most dangerous moment. Stay with the child and bring the help to you.' } ] },
        { tag: 'Reporting', ref: '14.4', q: 'Leo is safe. Your phone buzzes: the para group chat is asking, “OMG what happened with Leo??”', o: [
          { s: 4, t: 'Ignore the chat, tell the teacher and case manager now, and write it up.', f: 'The right people know quickly, there is a record, and Leo’s privacy is protected.' },
          { s: 3, t: 'Leave the chat alone, and tell the teacher at the end of the day.', f: 'Good call on the chat. But the open gate is still a risk, so this can’t wait until dismissal.' },
          { s: 2, t: 'Reply, “He’s fine, long story!” and then go and tell the teacher.', f: 'It feels harmless, but it confirms that something happened to a named student. Keep him out of the chat completely.' },
          { s: 1, t: 'Explain what happened in the chat, so that everyone knows to watch the gate.', f: 'The gate does matter, so report it to the teacher and administration. A group chat is no place for a student’s story.' } ] } ] }
  ]
};

// Conference room. Cards are short versions of handbook sections.
window.LIBRARY = [
  { id: 'prompting', title: 'Prompting ladder', color: '#2f6db5', refs: ['B', '7.2'], sub: 'Start light, then fade',
    blocks: [['p', 'Unless the teacher or the student’s plan says otherwise, start at the top and move down only if you need to.'],
      ['steps', ['Visual: schedules, pictures, models', 'Gestural: pointing, signaling', 'Verbal: reminders or cues', 'Partial physical', 'Full physical: only when necessary and approved']],
      ['h', 'Every time'], ['ul', ['Wait before you prompt.', 'Fade as soon as you see progress.', 'Follow the student’s own plan.']]] },
  { id: 'who', title: 'Who to ask', color: '#c4492f', refs: ['17.1'], sub: 'The right person, first time',
    blocks: [['dl', [['Schedules and routines', 'Classroom teacher. In general education, the teacher or the case manager.'], ['What or how much to prompt', 'MI or MI-A teacher. For Mild/Moderate, the case manager.'], ['Behavior', 'Check the behavior plan and IEP, then ask the case manager.'], ['Dedicated Adult Support', 'Case manager, then the Senior Team Lead (STL).'], ['Coverage or assignment', 'Teacher or case manager, then the STL or administration.'], ['Immediate safety', 'Call for support using school procedures. Then tell the teacher and case manager.'], ['IEPs or services', 'Always the case manager.'], ['Something doesn’t feel right', 'Start with the case manager, then administration.']]]] },
  { id: 'physical', title: 'Physical support', color: '#b9801f', refs: ['C', '8.3'], sub: 'When, how, and never',
    blocks: [['p', 'Only for safety or access. Always the least amount needed, and always in line with the student’s plan and your training.'],
      ['h', 'Never'], ['ul', ['Force as discipline, or for convenience', 'Restraint, unless you are trained and authorized', 'Holds or techniques the school has not approved', 'Physical support out of frustration or anger']],
      ['h', 'Pause and get help when'], ['ul', ['A situation grows beyond your role', 'Behavior becomes unsafe', 'You are not sure how to respond']], ['p', 'Report any unsafe or prohibited physical support immediately.']] },
  { id: 'das', title: 'What DAS is, and isn’t', color: '#4f8a3c', refs: ['11.1', 'H'], sub: 'Dedicated Adult Support',
    blocks: [['h', 'It is'], ['ul', ['Driven by student need', 'Structured and intentional', 'Supervised by licensed staff', 'Designed to build independence']], ['h', 'It isn’t'], ['ul', ['Permanent hovering', 'Ownership of a student', 'Independent instruction', 'A replacement for the teacher']], ['p', 'Share what you see. The team decides when support changes.']] },
  { id: 'work', title: 'Work systems', color: '#6a4a8c', refs: ['D', '10.3'], sub: 'Six quick rules',
    blocks: [['steps', ['Set up materials before the student begins.', 'Teach the system explicitly.', 'Let the student work independently.', 'Avoid helping unless it is needed.', 'Reinforce completion, not speed.', 'Fade support as independence grows.']]] },
  { id: 'behavior', title: 'Behavior tools', color: '#1f8a8a', refs: ['E', '9.4'], sub: 'Before, during, after',
    blocks: [['h', 'Tools you may see'], ['ul', ['Visual schedules', 'First–Then boards', 'Token systems and reinforcement charts', 'Calm-down tools']], ['h', 'When things escalate'], ['ul', ['Stay calm and neutral', 'Say less', 'Give space when appropriate', 'Follow crisis response procedures']], ['p', 'Use every tool as the plan is written. Changes go through the team.']] }
];

// "Read the student" moments, shown in the strip at the top of a classroom.
// [right call, what the player sees, why, handbook section]. {kid} becomes the student's name.
window.CUES = [
  ['wait', '{kid} has stopped, but is looking right at the materials.', 'Looking at the task usually means thinking. Give it time.', '7.3'],
  ['wait', '{kid} reaches out, pulls back, then reaches again.', 'That is a student working it out. A prompt now would interrupt.', '7.4'],
  ['wait', '{kid} is whispering the steps out loud.', 'Self-talk is independence in progress.', '6.3'],
  ['wait', '{kid} made a small mistake and is staring at it.', 'Noticing a mistake comes just before fixing it.', '10.3'],
  ['wait', '{kid} is moving slowly, but hasn’t stopped.', 'Slow is still independent. Speed isn’t the goal.', '10.3'],
  ['wait', '{kid} glances at the picture card, then back at the task.', 'The visual is doing the work, so you don’t have to.', '7.2'],
  ['wait', '{kid} is watching what a classmate does first.', 'Learning from a peer is a natural support. Let it work.', '11.3'],
  ['wait', 'It has been four seconds, and {kid} hasn’t answered you.', 'Four seconds feels long to you, not to the student. Allow time to process.', '12.1'],
  ['wait', '{kid} says, “I can do it.”', 'That is self-advocacy. Honor it, and stay nearby.', '11.4'],
  ['wait', '{kid} looks up at you, then looks back down and keeps going.', 'A quick check-in isn’t a request for help.', '6.4'],
  ['help', '{kid} has put everything down and turned away.', 'The student has left the task. A light prompt is the way back in.', '7.2'],
  ['help', '{kid} points to the talker, which is out of reach.', 'That is a clear request. A student’s voice should always be within reach.', '12.2'],
  ['help', '{kid} has repeated the same step three times and is getting tense.', 'Stuck and getting upset is the time for a small cue, before it grows.', '9.1'],
  ['help', '{kid} looks at you and holds up the “help” card.', 'Asking for help is a skill. Answer it right away.', '12.1'],
  ['help', '{kid} climbs onto a chair to reach the shelf.', 'Safety comes before wait time. Step in now.', '6.2'],
  ['help', '{kid} is looking around the room, and the materials are untouched.', 'There is no sign of a start. Try the lightest prompt that might work.', '7.2'],
  ['help', '{kid}’s hands are over both ears, and the room is getting louder.', 'That is communication. Offer the supports in the student’s plan.', '9.1'],
  ['help', '{kid} has started crying quietly.', 'Go over calmly and say little. The task can wait.', '9.4'],
  ['help', '{kid} is about to follow another class out of the door.', 'Active supervision means stepping in early.', '14.1'],
  ['help', '{kid} pushes the materials away and says, “I don’t get it.”', 'The student has told you what is wrong. Offer a light prompt, not the answer.', '7.3']
];
