const WK='https://upload.wikimedia.org/wikipedia/en/',TM='https://static.tvmaze.com/uploads/images/original_untouched/',IT='https://is1-ssl.mzstatic.com/image/thumb/';
const ITEMS=[
{id:'past',c:'#DDB99C',f:'#2A1710',r:.667,t:'Past Lives',k:'film',by:'Celine Song',y:2023,img:'https://images.metahub.space/poster/medium/tt13238346/img'},
{id:'dune',c:'#F0A63A',f:'#2A1204',r:.667,t:'Dune: Part Two',k:'film',by:'Denis Villeneuve',y:2024,img:'https://images.metahub.space/poster/medium/tt15239678/img'},
{id:'mood',c:'#C41020',f:'#FFE9D6',r:.667,t:'In the Mood for Love',k:'film',by:'Wong Kar-wai',y:2000,img:'https://images.metahub.space/poster/medium/tt0118694/img'},
{id:'spider',c:'#F66F0B',f:'#1B0510',r:.667,t:'Across the Spider-Verse',k:'film',by:'Dos Santos, Powers and Thompson',y:2023,img:'https://images.metahub.space/poster/medium/tt9362722/img'},
{id:'para',c:'#7FB184',f:'#0B2014',r:.667,t:'Parasite',k:'film',by:'Bong Joon Ho',y:2019,img:'https://images.metahub.space/poster/medium/tt6751668/img'},
{id:'whip',c:'#10171B',f:'#F2F4F4',r:.667,t:'Whiplash',k:'film',by:'Damien Chazelle',y:2014,img:'https://images.metahub.space/poster/medium/tt2582802/img'},
{id:'lunch',c:'#E7CAB7',f:'#3B1D12',r:.667,t:'The Lunchbox',k:'film',by:'Ritesh Batra',y:2013,img:'https://images.metahub.space/poster/medium/tt2350496/img'},
{id:'sev',c:'#8DB7CB',f:'#0B2038',r:0.667,t:'Severance',k:'show',by:'Season 2',y:2025,img:TM+'548/1371406.jpg'},
{id:'bear',c:'#C3CEE6',f:'#14234A',r:0.667,t:'The Bear',k:'show',by:'Season 1',y:2022,img:TM+'629/1574642.jpg'},
{id:'succ',c:'#384F6C',f:'#E9F0F7',r:0.75,t:'Succession',k:'show',by:'Season 4',y:2023,img:TM+'453/1134275.jpg'},
{id:'cher',c:'#ACB6AD',f:'#1C241E',r:0.675,t:'Chernobyl',k:'show',by:'Mini-series',y:2019,img:TM+'193/482599.jpg'},
{id:'panch',c:'#DDA06A',f:'#33190A',r:0.8,t:'Panchayat',k:'show',by:'Season 3',y:2024,img:TM+'517/1293627.jpg'},
{id:'blonde',c:'#A9BC7C',f:'#1C2109',r:1,t:'Blonde',k:'album',by:'Frank Ocean',y:2016,img:WK+'a/a0/Blonde_-_Frank_Ocean.jpeg'},
{id:'ram',c:'#97AACA',f:'#0A0D14',r:1,t:'Random Access Memories',k:'album',by:'Daft Punk',y:2013,img:IT+'Music115/v4/e8/43/5f/e8435ffa-b6b9-b171-40ab-4ff3959ab661/886443919266.jpg/800x800bb.jpg'},
{id:'rain',c:'#141625',f:'#F2B04A',r:1,t:'In Rainbows',k:'album',by:'Radiohead',y:2007,img:IT+'Music126/v4/dd/50/c7/dd50c790-99ac-d3d0-5ab8-e3891fb8fd52/634904032463.png/800x800bb.jpg'},
{id:'cold',c:'#24303B',f:'#E8DCC8',r:1,t:'cold/mess',k:'album',by:'Prateek Kuhad',y:2018,img:IT+'Music114/v4/59/4f/41/594f4117-78b6-0699-340f-84bda46cbe6b/075679801531.jpg/800x800bb.jpg'},
{id:'slow',c:'#AD0F04',f:'#FFE3CF',r:1,t:'The Slow Rush',k:'album',by:'Tame Impala',y:2020,img:IT+'Music115/v4/65/e3/e7/65e3e740-b69f-f5cb-f2e6-7dedb5265ac9/19UMGIM96748.rgb.jpg/800x800bb.jpg'},
{id:'okc',c:'#B4D5E7',f:'#10263A',r:1,t:'OK Computer',k:'album',by:'Radiohead',y:1997,img:IT+'Music116/v4/07/60/ba/0760ba0f-148c-b18f-d0ff-169ee96f3af5/634904078164.png/800x800bb.jpg'},
{id:'pira',c:'#2D3691',f:'#F7E7A0',r:0.667,t:'Piranesi',k:'book',by:'Susanna Clarke',y:2020,img:IT+'Publication116/v4/2c/2e/b4/2c2eb4b8-6a28-c926-b0ed-03fbd7ed2ce0/1031214040.jpg/800x800bb.jpg'},
{id:'tom',c:'#0E4C6C',f:'#F5F3E9',r:0.648,t:'Tomorrow, and Tomorrow, and Tomorrow',k:'book',by:'Gabrielle Zevin',y:2022,img:IT+'Publication221/v4/0a/52/d9/0a52d9fc-a8cc-af1d-fe3a-5d27e9858212/9780593321218.d.jpg/800x800bb.jpg'},
{id:'klara',c:'#CC262A',f:'#FFF1C9',r:0.648,t:'Klara and the Sun',k:'book',by:'Kazuo Ishiguro',y:2021,img:IT+'Publication116/v4/ba/7b/b0/ba7bb051-38ad-3553-98a4-1c93b41c0fbd/9780593318188.d.jpg/800x800bb.jpg'},
{id:'tiger',c:'#02B5B9',f:'#00282A',r:0.657,t:'The White Tiger',k:'book',by:'Aravind Adiga',y:2008,img:IT+'Publication221/v4/a5/b0/1e/a5b01ea5-2305-15fa-17fb-58088b169bcb/9781416562733.jpg/800x800bb.jpg'}];

const LOG=[
['blonde','2026-12-26',5,'Put it on for the drive. Sat in the parking lot till it ended.'],
['past','2026-12-24',4,'Texted an old friend after this.'],
['sev','2026-12-20',4,'Still thinking about the goats.'],
['pira','2026-12-11',5,'Slow start, then I could not put it down.'],
['spider','2026-11-28',5,'Second time and I still missed half the details.'],
['cold','2026-11-15',4,'On repeat all of November.'],
['whip','2026-10-17',5,'Watch it with headphones.'],
['panch','2026-08-30',5,'Finished it in two nights.'],
['tom','2026-08-22',4,'Made me miss building something with a friend.'],
['lunch','2026-08-15',4,'Do not watch this hungry.'],
['rain','2026-08-08',5,'Mostly for Reckoner.'],
['mood','2026-08-02',4,'Nothing happens and I was glued.'],
['succ','2026-06-21',5,'Not one of them deserved it.'],
['ram','2026-05-09',4,'No skips.'],
['klara','2026-03-14',4,'Sadder than I expected.'],
['bear','2026-01-18',4,'The loudest kitchen on TV.']];
const LATER=['dune','para','slow','tiger','cher','okc'];
const FOUR=['spider','panch','blonde','pira'];
