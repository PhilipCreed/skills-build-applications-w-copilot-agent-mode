import { Activity, Team, User, Workout } from '../models/index.js';
import { Types } from 'mongoose';

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(_input: unknown) {
  if(typeof _input !== 'object' || _input === null) {
      throw Object.assign(new Error('input must be a non-null object'), { status: 400 });
  }
  if(!('userId' in _input) || typeof _input.userId !== 'string') {
    throw Object.assign(new Error('input must have non-null string userID'), { status: 400 });
  }
  if(!('teamId' in _input) || typeof _input.teamId !== 'string') {
    throw Object.assign(new Error('input must have non-null string teamId'), { status: 400 });
  }
  if(!('type' in _input) || typeof _input.type !== 'string') {
    throw Object.assign(new Error('input must have non-null string type'), { status: 400 });
  }
  if(!('minutes' in _input) || typeof _input.minutes !== 'number') {
    throw Object.assign(new Error('input must have non-null number minutes'), { status: 400 });
  }

   if(_input.type === '') {
    throw Object.assign(new Error('type must be non-empty'), { status: 400 });
  }

if (
  !Types.ObjectId.isValid(_input.userId) ||
  !Types.ObjectId.isValid(_input.teamId)
) {
  throw Object.assign(new Error('Invalid user or team ID'), { status: 400 });
}

const [user, team] = await Promise.all([
  User.findById(_input.userId),
  Team.findById(_input.teamId),
]);

if (!user) {
  throw Object.assign(new Error('User not found'), { status: 404 });
}

if (!team) {
  throw Object.assign(new Error('Team not found'), { status: 404 });
}

if (!Number.isFinite(_input.minutes) || _input.minutes <= 0) {
  throw Object.assign(new Error('minutes must be a positive number'), { status: 400 });
}
const activity = await Activity.create({
  user: user._id,
  team: team._id,
  type: _input.type,
  minutes: _input.minutes,
  points: _input.minutes, // one point per minute
  occurredAt: new Date(),
});
  
return activity;
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(_input: unknown) {
  if(typeof _input !== 'object' || _input === null) {
      throw Object.assign(new Error('input must be a non-null object'), { status: 400 });
  }
  if(!('name' in _input) || typeof _input.name !== 'string') {
    throw Object.assign(new Error('input must have non-null string name'), { status: 400 });
  } 
  if(!('mascot' in _input) || typeof _input.mascot !== 'string') {
    throw Object.assign(new Error('input must have non-null string mascot'), { status: 400 });
  }

  //if(!('type' in _input) || typeof _input.type !== 'string') {
  //  throw Object.assign(new Error('input must have non-null string type'), { status: 400 });
  //}
// members
if(_input.name === '') {
  throw Object.assign(new Error('input must have a non-empty name'), { status: 400 });
}

var members = null;
if('members' in _input) {
  members = _input.members;
} else {
  members = [];
}
  


const team = await Team.create({
  name: _input.name,
  mascot: _input.mascot,
  members: members,

});
  
return team;
}

export async function getLeaderboard() {
  const teams = await Team.aggregate([
  {
    $lookup: {
      from: Activity.collection.name,
      localField: '_id',
      foreignField: 'team',
      as: 'activities',
    },
  },
  {
    $project: {
      _id: 0,
      teamName: '$name',
      totalPoints: { $sum: '$activities.points' },
    },
  },
  { $sort: { totalPoints: -1, teamName: 1 } },
]);

return teams.map((team, index) => ({
  ...team,
  rank: index + 1,
}));


}

export async function suggestWorkouts(_userEmail: string) {
  const user = await User.findOne({ email: _userEmail }).lean();
  if (!user) {
    throw Object.assign(new Error(`No user found with email address ${_userEmail}`), { status: 404 });
  }

  const recentActivities = await Activity.find({ user: user._id })
    .sort({ occurredAt: -1 })
    .limit(5)
    .select('type')
    .lean();
  const recentFocuses = [...new Set(
    recentActivities
      .map(({ type }) => type)
      .filter((type) => type !== user.fitnessGoal),
  )];
  const workouts = await Workout.find({
    focus: { $in: [user.fitnessGoal, ...recentFocuses] },
  }).lean();

  const suggestions: Array<(typeof workouts)[number] & { reason: string }> = [];
  const goalWorkout = workouts.find(({ focus }) => focus === user.fitnessGoal);
  if (goalWorkout) {
    suggestions.push({ ...goalWorkout, reason: 'Matched fitness goal: ' + user.fitnessGoal });
  }

  for (const focus of recentFocuses) {
    const workout = workouts.find((candidate) => candidate.focus === focus);
    if (workout && !suggestions.some((suggestion) => suggestion.focus === focus)) {
      suggestions.push({ ...workout, reason: 'Based on recent activity: ' + focus });
    }
  }

  return suggestions;
}

export { User };
