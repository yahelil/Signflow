// Names for exact numeric lookups. Only play a combined number when its recording exists.
const units = 'ZERO ONE TWO THREE FOUR FIVE SIX SEVEN EIGHT NINE TEN ELEVEN TWELVE THIRTEEN FOURTEEN FIFTEEN SIXTEEN SEVENTEEN EIGHTEEN NINETEEN'.split(' ');
const tens = 'ZERO TEN TWENTY THIRTY FORTY FIFTY SIXTY SEVENTY EIGHTY NINETY'.split(' ');
export const numberNames = {...units};
for (let i = 20; i < 100; i++) {
  numberNames[i] = tens[Math.floor(i / 10)] + (i % 10 ? '-' + units[i % 10] : '');
}
for (let i = 1; i <= 9; i++) {
  numberNames[i * 100] = units[i] + '-HUNDRED';
  numberNames[i * 1000] = units[i] + '-THOUSAND';
}
numberNames[10000] = 'TEN-THOUSAND';

// These mappings supplement the exact English labels in clips.json.
export const phrases = {
  "1 o'clock": 'TIME-ONE', "10 o'clock": 'TIME-TEN', "11 o'clock": 'TIME-ELEVEN',
  "12 o'clock": 'TIME-TWELVE', "2 o'clock": 'TIME-TWO', "3 o'clock": 'TIME-THREE',
  "4 o'clock": 'TIME-FOUR', "5 o'clock": 'TIME-FIVE', "6 o'clock": 'TIME-SIX',
  "7 o'clock": 'TIME-SEVEN', "8 o'clock": 'TIME-EIGHT', "9 o'clock": 'TIME-NINE',
  'a little': 'LITTLE', 'a lot of': 'MANY', 'able to': 'CAN', 'at noon': 'AFTERNOON',
  'cell phone': 'MOBILE-PHONE', 'close friend': 'BEST-FRIEND', 'deaf school': 'DEAFSCHOOL',
  'do not care': 'DONT-CARE', 'do not feel like': 'DONT-FEEL-LIKE', 'do not have': 'DONT-HAVE',
  'do not know': 'DONT-KNOW', 'do not like': 'DONT-LIKE', 'do not mind': 'DONT-MIND',
  'do not need': 'DONT-NEED', 'do not wanna': 'DONT-WANNA', 'do not want': 'DONT-WANT',
  "eight o'clock": 'TIME-EIGHT', "eleven o'clock": 'TIME-ELEVEN', 'excuse me': 'EXCUSE',
  "five o'clock": 'TIME-FIVE', 'for example': 'EXAMPLE', "four o'clock": 'TIME-FOUR',
  'go to sleep': 'SLEEP', 'good bye': 'GOODBYE', 'hot dog': 'HOTDOG', 'how much': 'HOW-MANY',
  'ice cold': 'COLD', "nine o'clock": 'TIME-NINE', 'not care': 'DONT-CARE',
  'not feel like': 'DONT-FEEL-LIKE', 'not have': 'DONT-HAVE', 'not know': 'DONT-KNOW',
  'not like': 'DONT-LIKE', 'not mind': 'DONT-MIND', 'not need': 'DONT-NEED',
  'not wanna': 'DONT-WANNA', 'not want': 'DONT-WANT', "one o'clock": 'TIME-ONE',
  'open the book': 'OPEN-BOOK', 'park the car': 'PARKING', 'pay attention': 'ATTENTION',
  'ride a bike': 'BICYCLE', 'see ya': 'GOODBYE', "seven o'clock": 'TIME-SEVEN',
  "six o'clock": 'TIME-SIX', "ten o'clock": 'TIME-TEN', 'thank u': 'THANK-YOU',
  "three o'clock": 'TIME-THREE', "twelve o'clock": 'TIME-TWELVE', "two o'clock": 'TIME-TWO',
  'video call': 'VIDEOCALL', 'wash my hands': 'WASH-HANDS', 'wash your hands': 'WASH-HANDS',
  'you are welcome': 'WELCOME'
};

export const aliases = {
  'airport': 'AIRPLANE', 'american': 'AMERICA', 'asleep': 'SLEEP', 'assignment': 'HOMEWORK',
  'ate': 'EAT', 'attempt': 'TRY', 'automobile': 'CAR', 'beautiful': 'PRETTY', 'began': 'START',
  'bike': 'BICYCLE', 'bought': 'BUY', 'bread': 'SLICED-BREAD', 'broke': 'BREAK',
  'brought': 'BRING', 'built': 'BUILD', 'bunny': 'RABBIT', 'bye': 'GOODBYE', 'came': 'COME',
  'cash': 'MONEY', 'cellphone': 'MOBILE-PHONE', 'chilly': 'COLD', 'chuckle': 'LAUGH',
  'cloudy': 'CLOUD', 'colour': 'COLOR', 'communicate': 'COMMUNICATION', 'could': 'CAN',
  'dad': 'FATHER', 'daddy': 'FATHER', 'difficult': 'HARD', 'drank': 'DRINK', 'drove': 'DRIVE',
  'drowsy': 'SLEEPY', 'each': 'EVERY', 'eaten': 'EAT', 'educator': 'TEACHER',
  'everybody': 'EVERYONE', 'everywhere': 'ALL-OVER', 'eyeglass': 'GLASSES',
  'favourite': 'FAVORITE', 'felt': 'FEEL', 'flight': 'AIRPLANE', 'folks': 'PEOPLE', 'food': 'EAT',
  'forgetting': 'FORGET', 'found': 'FIND', 'french': 'FRANCE', 'garden': 'PLANT', 'gave': 'GIVE',
  'glad': 'HAPPY', 'got': 'GET', 'grandma': 'GRANDMOTHER', 'grandpa': 'GRANDFATHER',
  'grateful': 'THANK-YOU', 'greetings': 'HELLO', 'grown': 'GROW', 'had': 'HAVE', 'hand': 'HANDS',
  'happiness': 'HAPPY', 'has': 'HAVE', 'healthy': 'HEALTH', 'hear': 'LISTEN', 'heard': 'LISTEN',
  'hey': 'HELLO', 'hi': 'HELLO', 'humour': 'LAUGH', 'ill': 'SICK', 'in': 'INSIDE',
  'instructor': 'TEACHER', 'job': 'WORK', 'journey': 'TRAVEL', 'joy': 'HAPPY', 'kids': 'CHILDREN',
  'knew': 'KNOW', 'known': 'KNOW', 'large': 'BIG', 'laughter': 'LAUGH', 'learnt': 'LEARN',
  'made': 'MAKE', 'mama': 'MOTHER', 'maths': 'MATH', 'me': 'I', 'medical': 'MEDICINE',
  'men': 'MAN', 'met': 'MEET', 'might': 'MAYBE', 'mine': 'MY', 'mom': 'MOTHER', 'momma': 'MOTHER',
  'mommy': 'MOTHER', 'nana': 'GRANDMOTHER', 'nap': 'SLEEP', 'necessary': 'NEED',
  'noon': 'AFTERNOON', 'nope': 'NO', 'normal': 'NATURE', 'ok': 'OKAY', 'pardon': 'EXCUSE',
  'persons': 'PEOPLE', 'phone': 'MOBILE-PHONE', 'plane': 'AIRPLANE', 'practise': 'PRACTICE',
  'professor': 'TEACHER', 'puppy': 'DOG', 'purchase': 'BUY', 'quiz': 'EXAM', 'ran': 'RUN',
  'rehearse': 'PRACTICE', 'repeat': 'AGAIN', 'require': 'NEED', 'rode': 'RIDE', 'sadness': 'SAD',
  'said': 'SAY', 'sang': 'SING', 'sat': 'SIT', 'saw': 'SEE', 'seen': 'SEE', 'should': 'MUST',
  'shut': 'CLOSE', 'slept': 'SLEEP', 'slowly': 'SLOW', 'snowy': 'SNOW', 'song': 'MUSIC',
  'spell': 'FINGERSPELL', 'spoke': 'SPEAK', 'spoken': 'SPEAK', 'sport': 'SPORTS', 'store': 'SHOP',
  'sunny': 'SUN', 'swam': 'SWIM', 'taught': 'TEACH', 'teen': 'TEENAGER', 'television': 'TV',
  'terrible': 'AWFUL', 'textbook': 'BOOK', 'thank': 'THANK-YOU', 'thankful': 'THANK-YOU',
  'thanks': 'THANK-YOU', 'them': 'THEY', 'thought': 'THINK', 'tiredness': 'TIRED',
  'toilet': 'BATHROOM', 'told': 'TELL', 'took': 'TAKE', 'tooth': 'TEETH',
  'understood': 'UNDERSTAND', 'usa': 'AMERICA', 'village': 'TOWN', 'walked': 'WALK', 'went': 'GO',
  'windy': 'WIND', 'women': 'WOMAN', 'won': 'WIN', 'wore': 'WEAR', 'written': 'WRITE',
  'wrote': 'WRITE', 'yep': 'YES', 'yours': 'YOUR'
};
