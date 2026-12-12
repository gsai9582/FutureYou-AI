const paths=[
['ML Engineer','Python,SQL,Statistics,Pandas,Model evaluation,Deployment','predict busy hours','compare a baseline with a trained model','monitor model drift','design a retraining pipeline'],
['Full Stack Developer','HTML,JavaScript,React,SQL,APIs,Deployment','build a booking tool','test the sign-up flow','add real-time updates','lead a release with rollback tests'],
['Data Analyst','SQL,Statistics,Excel,Python,Tableau,Storytelling','visualize weekly activity','check for missing data','automate a monthly report','present a decision backed by data'],
['Cloud Engineer','Linux,Networking,AWS,Python,Docker,Monitoring','host a status page','test recovery from downtime','automate deployments','run a service reliability review'],
['Product Designer','Research,Figma,Wireframes,Prototyping,Accessibility,Usability testing','prototype a mobile guide','watch three people use it','build an accessible component library','lead a design critique']
]
const topics=['campus events','sports matches','live concerts','local tours']

const levels=['Undergraduate','School student','Postgraduate','Graduate']
const skills=p=>p[1].split(',')
const allSkills=new Set(paths.flatMap(skills))

function calculate({role,hours,known,year,topic,level}) {
  const validIndex=(i,n)=>Number.isInteger(i)&&i>=0&&i<n
  if (!validIndex(role,paths.length)||!validIndex(topic,topics.length)||!validIndex(year,5)||
      !levels.includes(level)||!Number.isInteger(hours)||hours<2||hours>20||
      !Array.isArray(known)||known.length>allSkills.size||!known.every(s=>allSkills.has(s))) {
    throw new Error('Invalid planner settings')
  }
  const plan={role,hours,known:[...new Set(known)],year,topic,level}
  const p=paths[role],m=skills(p).filter(s=>!known.includes(s))
  const alt=hours<19?hours+2:hours-2
  const weeks=h=>Math.ceil(m.length*36/h)
let first=m.length?'Start with '+m[0]+'. '+(m.length>1?'Then practice '+m.slice(1).join(', ')+'. ':''):'Use your existing skills. '
let tasks=[first+'For '+topics[topic]+', '+p[2]+'. '+(level==='School student'?'Ask a teacher for feedback.':level==='Graduate'?'Share a short case study with a hiring team.':level==='Postgraduate'?'Document your research question.':'Demo it to a campus club.'),'Use your '+topics[topic]+' project to '+p[3]+'. Record what changed and why.','Work with a teammate to '+p[4]+'. Publish a before-and-after comparison.','Take ownership of a larger project. Your next challenge is to '+p[5]+'.','Mentor a beginner in '+skills(p)[0]+'. Turn your work on '+topics[topic]+' into a portfolio talk for '+p[0]+' roles.']

  return {plan,tasks,missing:m,weeks:weeks(hours),alternativeWeeks:weeks(alt)}
}
if(typeof module!=='undefined')module.exports={calculate}
