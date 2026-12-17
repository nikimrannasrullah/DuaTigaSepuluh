/**
 * Hive Mind prompts. Good prompts have one obvious answer most people pick, plus a few common alternatives.
 * Keep them general (not region-specific) so any group can play.
 */
export const HIVE_MIND_PROMPTS: string[] = [
  // Food & drink
  'Name a fruit that’s yellow', 'A popular pizza topping', 'Something you put on toast', 'A food that’s red',
  'Something people drink in the morning', 'A flavour of ice cream', 'A fruit that’s red', 'A vegetable kids hate',
  'Something you eat with a spoon', 'A food you eat with your hands', 'Something people put in coffee', 'A type of nut',
  'A food that’s crunchy', 'A food that’s spicy', 'A breakfast food', 'Something you’d find on a burger',
  'A fizzy drink', 'Something you dip in ketchup', 'A food that comes in a can', 'Something sweet you eat at a party',
  'A green vegetable', 'A fruit with a hard shell or skin', 'Something people eat at the cinema', 'A sandwich filling',
  'A food that’s round', 'Something you bake in an oven', 'A type of pasta', 'Something you put in a salad',
  'A food people eat on their birthday', 'A food that’s white', 'A hot drink', 'Something you’d order at a fast food place',
  // Animals
  'An animal you’d see at the zoo', 'A pet people keep at home', 'An animal that lives in the sea', 'An animal that can fly',
  'An animal with stripes', 'An animal with a long neck or long nose', 'A farm animal', 'An animal people are scared of',
  'A small animal', 'An animal that hops', 'An animal that’s slow', 'An animal that’s fast',
  'A bird', 'An insect', 'An animal that’s black and white', 'An animal in the jungle',
  'An animal that lives in the cold', 'An animal that sleeps a lot', 'A baby animal', 'An animal sound',
  // Home & everyday objects
  'Something you find in a kitchen', 'Something you find in a bathroom', 'Something in your bedroom', 'Something you find in a school bag',
  'Something you take to the beach', 'Something that’s cold', 'Something that’s hot', 'Something that has wheels',
  'Something that has buttons', 'Something you plug into the wall', 'Something you find in a wallet', 'Something you lose all the time',
  'Something you charge every night', 'Something with a screen', 'Something people carry when it rains', 'Something that’s soft',
  'Something that’s sharp', 'Something that rings', 'Something you open and close', 'Something you put in a fridge',
  'Something that’s made of glass', 'Something that’s made of wood', 'Something with a lid', 'Something you find in a toolbox',
  'Something you wear on your head', 'Something you wear on your feet', 'Something you wear when it’s cold', 'Something you sit on',
  'Something you find on a desk', 'Something you find in a car', 'Something you pack for a holiday', 'Something people collect',
  'Something you clean with', 'Something round', 'Something that’s square', 'Something that’s heavy',
  'Something that’s light as a feather', 'Something that floats', 'Something that sticks', 'Something you find in a garden',
  // Colours, shapes, nature
  'A colour you’d find on a flag', 'A colour of a car', 'Something that’s green', 'Something that’s blue',
  'Something in the sky', 'A type of weather', 'Something you see at night', 'A flower',
  'Something at the beach', 'Something in a forest', 'Something that grows', 'A shape',
  'A planet', 'Something that’s yellow', 'Something that’s orange', 'Something that’s pink',
  // People & jobs
  'A job where people wear a uniform', 'A job that needs a lot of studying', 'A job you’d want as a kid', 'A job that’s dangerous',
  'Someone who works at a hospital', 'Someone who works at night', 'A famous superhero', 'A fairy tale character',
  'A cartoon character', 'A famous scientist', 'Someone you’d call for help', 'A family member',
  'A job that works outside', 'A job with tools', 'A job in a restaurant', 'Someone famous for singing',
  // Places
  'A place you go on holiday', 'A country in Europe', 'A country in Asia', 'A city everyone has heard of',
  'A place you need a ticket to enter', 'A place where it’s very quiet', 'A place where you wait in line', 'A place people go on a date',
  'A room in a house', 'A place you go on the weekend', 'A place you’d find lots of people', 'A shop in a mall',
  'A place you go when you’re sick', 'A famous building or landmark', 'A place with lots of water', 'A place kids love',
  // Activities & things people do
  'Something people do first thing in the morning', 'Something people do before bed', 'A sport played with a ball', 'A hobby',
  'Something you do at a party', 'Something people do on their phone', 'A game kids play', 'Something you do at the beach',
  'A way to travel', 'Something people do when they’re bored', 'Something people do when they’re nervous', 'A board game',
  'An Olympic sport', 'Something you do at the gym', 'A chore people hate', 'Something you do on a rainy day',
  'Something people do on New Year’s Eve', 'Something you do in the car', 'A reason to be late', 'Something people do on holiday',
  'An exercise', 'A dance move', 'Something people say when they’re surprised', 'A word people say a lot',
  // School, work, tech
  'A school subject', 'Something a teacher says', 'Something you find in a classroom', 'Something that makes a good excuse for no homework',
  'A social media app', 'A website people visit every day', 'A video game', 'Something people do on a computer',
  'Something you need a password for', 'A famous brand', 'A car brand', 'A phone brand',
  'Something that runs on batteries', 'Something with a remote control', 'An emoji people use a lot', 'Something people stream',
  // Entertainment
  'A musical instrument', 'A type of music', 'A famous movie', 'A Disney movie',
  'A scary movie monster', 'A circus act', 'A magic trick', 'A famous band or singer',
  'A TV show everyone knows', 'A cartoon animal', 'A famous wizard', 'A superpower you’d want',
  'Something at a birthday party', 'Something at a wedding', 'Something at a funfair', 'A Christmas decoration',
  // Feelings, body, misc
  'A part of the face', 'A part of the body you can bend', 'Something that makes people laugh', 'Something that makes people cry',
  'Something people are afraid of', 'Something that smells good', 'Something that smells bad', 'Something that’s loud',
  'Something that’s sticky', 'Something that’s expensive', 'Something that’s cheap', 'Something that’s old',
  'Something you’d find in a haunted house', 'Something people do when they’re happy', 'Something you say to a baby', 'A good gift for a friend',
  'A month of the year', 'A day of the week people love', 'A number people think is lucky', 'A reason people go to the doctor',
  'Something that comes in pairs', 'Something that has a tail', 'Something that has stripes', 'Something with spots',
  'Something you can blow', 'Something you can climb', 'Something you can fold', 'Something you can pop',
  'Something that melts', 'Something that bounces', 'Something that spins', 'Something you can open with a key',
  'Something people forget to bring', 'Something you’d save in a fire', 'Something you’d take to a desert island', 'Something people do with a bottle',
  'A first name that’s popular', 'A famous person everyone knows', 'Something that’s always late', 'Something that tastes better cold',
];
