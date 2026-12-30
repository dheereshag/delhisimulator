export interface Page { id: string; book: string; by: string; title: string; words: readonly string[] }

/** One page each out of the twelve books that came with the shelf. */
export const PAGES: readonly Page[] = [
  { id: 'repair', book: 'The Scooter and Its Owner', by: 'Printed 1983. Coffee added later', title: 'Chapter 4: It will not start', words: [
    'First, check that there is petrol. You will say there is petrol. Check.',
    'Next, tilt the scooter to the left and wait. Nobody knows why this works. The factory has asked us not to discuss it.',
    'If it still does not start, walk around it once. The scooter must not feel that you need it.'] },
  { id: 'dream', book: 'What Your Dream Means', by: 'A railway bookstall edition', title: 'S', words: [
    'Snake: money is coming. Stairs: money is going. Soup: you went to bed hungry.',
    'To dream of a school examination means that you once sat an examination. This dream stops at the age of ninety.',
    'If you dream that you cannot find your slippers, look under the bed. It is not a dream.'] },
  { id: 'stars', book: 'The Night Sky for Those Who Have One', by: 'Raghavan’s copy. His name is in it, twice', title: 'From a city', words: [
    'From most roofs you can count eleven stars. Do not be sad about the others. They are not gone, they are only behind the light, which is behind the dust.',
    'Give your eyes ten minutes. After ten minutes there are nineteen.',
    'In the margin, in pencil: 23, on 4 January, after the rain. M. was here.'] },
  { id: 'love', book: 'Monsoon of the Heart', by: 'Volume 6. There is no volume 5', title: 'In which he comes back', words: [
    '“You are wet,” said Meenakshi. “It is raining,” said Vikrant. They both looked out of the window, where it was.',
    'Eleven years had passed since the misunderstanding about the umbrella. She was holding it now.',
    '“Tea?” she asked. It was the longest speech she had ever made.'] },
  { id: 'exam', book: 'Somebody’s Exam Notes', by: 'Blue ink, then green, then despair', title: 'IMPORTANT, will come', words: [
    'Causes of the revolution: 1. bread 2. taxes 3. ask Pooja.',
    'The mitochondria is the powerhouse of the cell. Mother is the powerhouse of the house. The electricity board is the powerhouse of nothing.',
    'On the last page, very small: Passed. 61%. Whoever has this now, you will too.'] },
  { id: 'cook', book: 'Lentils for One', by: 'A gift from Mum. She has corrected it', title: 'Yellow lentils', words: [
    'Wash the lentils three times. (FOUR. Mum)',
    'Add a pinch of turmeric and salt to taste. (Whose taste? A small spoon. Mum)',
    'Simmer until done. Serves one. (Always make for two, somebody will come. If nobody comes there is tomorrow. Mum)'] },
  { id: 'polite', book: 'Letters for All Occasions', by: 'With 40 examples', title: 'Example 17: To a landlady, concerning a leak', words: [
    'Respected Madam, It is with great happiness that I write to you about the ceiling.',
    'The water it provides is clean and regular, and I have no complaint about its quality. I ask only if it could come through the tap.',
    'I remain, Madam, as does the leak, yours faithfully.'] },
  { id: 'birds', book: 'Birds of the Plains, Pocket Edition', by: 'Slightly eaten', title: 'The house crow', words: [
    'Grey neck, black everything else. Voice: an opinion. Found wherever there is lunch.',
    'A crow remembers a face for years, and tells its children. Be polite to crows.',
    'The kite, above, is larger and more beautiful, and steals only from professionals.'] },
  { id: 'detective', book: 'The Case of the Third Lunch Tin', by: 'The last page is missing', title: 'Page 188', words: [
    '“There were three lunch boxes on the 8:04,” said Inspector D’Mello, “and only two men who had wives.”',
    'Nobody in the compartment moved. The fan turned. Somebody’s pickle was leaking.',
    '“Which means,” he went on, walking slowly to the window, “that the murderer can cook. It was you, Mr'] },
  { id: 'money', book: 'Get Rich by Thursday', by: 'Price struck out, ₹20', title: 'Lesson one', words: [
    'Rich people get up at four in the morning. So do milkmen. Ask yourself what the difference is, and then write a book about it.',
    'Put away a little every week, before you have spent it. This is the only true sentence here, and it is why it is on page 3, where people stop.',
    'Lesson two is available for ₹900.'] },
  { id: 'poems', book: 'Forty Short Poems', by: 'S. Tripathi. Yes, that one, next door', title: 'Lane, evening', words: [
    'The tap runs dry. / The kettle does not know this yet.',
    'Nine doors, nine lentils, / one smell of rain between them.',
    'Somebody’s son comes home, / counts his change, / and gives the dog the biscuit.'] },
  { id: 'city', book: 'A Walker’s Guide to Delhi', by: 'Seventh city, eighth edition', title: 'Before you set out', words: [
    'Seven cities have stood here, some say eleven. Each was built by a man who had looked at the last one and thought: no, a bit to the left.',
    'None of them finished. That is the secret of the place. You have not come too late for it.',
    'Wear shoes that you do not mind meeting again.'] },
];

export const pageById = (id: string): Page | undefined => PAGES.find(page => page.id === id);
