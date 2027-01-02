/**
 * Expert computer opponent: strategy data. Generated, not written by hand.
 *
 * Each line is [build order, repeating tail, safety turns, spare ship,
 * Carrier habit, Black Hole weight]; expertLines.ts explains the fields.
 */
import type { BotSpeciesId } from '../botTypes.ts';
import type { LineData } from './expertLines.ts';

/** Lines written from strategy notes, used in every matchup. */
export const SHARED_LINES: ReadonlyArray<readonly [BotSpeciesId, string, LineData]> = [
  ['HUM', 'video: orbital dreadnought', ['ORB CAR CAR DRE CAR COM COM', 'FIG DEF COM', 2, 'DEF', 2, 0]],
  ['HUM', 'carrier tactical', ['CAR CAR ORB COM TAC TAC', 'TAC FIG', 2, 'DEF', 0, 0]],
  ['HUM', 'fast carrier commander', ['CAR CAR CAR COM COM', 'FIG COM', 2, 'DEF', 2, 0]],
  ['HUM', 'greedy orbital', ['ORB ORB ORB CAR CAR BAT TAC TAC', 'TAC DRE', 2, 'DEF', 0, 0]],
  ['HUM', 'frigate rush', ['CAR FIG FIG FRI FRI FRI', 'FRI FIG', 2, 'DEF', 2, 0]],
  ['HUM', 'science wall', ['ORB CAR CAR SCI ORB SCI', 'DEF TAC', 2, 'DEF', 1, 0]],
  ['HUM', 'guardian tactical', ['CAR COM GUA CAR ORB TAC TAC', 'TAC CAR', 2, 'DEF', 0, 0]],
  ['HUM', 'Judd: earth ships', ['ORB ORB ORB CAR CAR CAR CAR EAR EAR', 'CAR EAR DEF', 2, 'DEF', 1, 0]],
  ['HUM', 'Judd: double science', ['ORB ORB CAR CAR SCI SCI', 'DEF CAR ORB', 2, 'DEF', 1, 0]],
  ['HUM', 'starship aggro', ['CAR FIG STA COM STA', 'INT FIG STA', 2, 'DEF', 0, 0]],
  ['XEN', 'Judd: chrono', ['ZEN BUG CHR ZEN QUE ZEN', 'ZEN QUE', 2, 'XEN', 0, 0]],
  ['XEN', 'Judd: queen race', ['BUG QUE', 'ANT ANT ANT BUG', 2, 'XEN', 0, 0]],
  ['XEN', 'Judd: swarms then queen', ['BUG DSW DSW QUE DSW', 'DSW ANT', 2, 'XEN', 0, 0]],
  ['XEN', 'Judd: oxite faces', ['EVO OXF EVO OXF EVO OXF', 'EVO ASF', 2, 'XEN', 0, 0]],
  ['XEN', 'Judd: faces mix', ['BUG EVO OXF EVO ASF EVO ASF', 'EVO ASF', 2, 'XEN', 0, 0]],
  ['XEN', 'Judd: asterite aggro', ['EVO EVO ASF ASF', 'EVO ASF', 2, 'XEN', 0, 0]],
  ['XEN', 'Judd: swarm finish', ['ZEN BUG CHR BUG BUG MAN HEL HEL', 'BUG HEL MAN HEL', 2, 'XEN', 0, 0]],
  ['XEN', 'video: double queen hornets', ['BUG BUG QUE QUE HEL MAN HEL', 'HEL MAN XEN', 2, 'XEN', 0, 0]],
  ['XEN', 'Judd: left alone', ['ZEN BUG CHR QUE ZEN QUE HEL', 'HEL ZEN CHR', 2, 'XEN', 0, 0]],
  ['XEN', 'Judd: asterite pressure', ['BUG EVO EVO ASF QUE', 'EVO ASF ANT', 2, 'XEN', 0, 0]],
  ['XEN', 'early pool', ['SAC BUG QUE', 'ANT BUG QUE', 2, 'XEN', 0, 0]],
  ['CEN', 'video: vigor family', ['VIG VIG VIG POW LEG FUR TER WIS FAM FAM', 'FAM FAM WIS', 2, 'FEA', 0, 0]],
  ['CEN', 'fury rush', ['FUR FUR VIG FUR', 'FUR ANG', 2, 'FEA', 0, 0]],
  ['CEN', 'vigor power', ['VIG VIG VIG POW POW DES', 'FAM DES', 2, 'FEA', 0, 0]],
  ['CEN', 'wide family', ['LEG VIG FEA ANG WIS EQU FAM FAM', 'FAM TER FUR', 2, 'FEA', 0, 0]],
  ['CEN', 'domination', ['VIG LEG VIG DOM DES', 'FAM DES', 2, 'FEA', 0, 0]],
  ['CEN', 'terror fury', ['VIG TER VIG FUR FUR TER', 'FUR TER', 2, 'FEA', 0, 0]],
  ['CEN', 'Judd: ark into fears', ['VIG VIG VIG POW LEG DES DOM', 'FEA DES', 2, 'FEA', 0, 0]],
  ['CEN', 'entropy', ['VIG VIG ENT ENT', 'ENT FAM', 2, 'FEA', 0, 0]],
  ['ANC', 'video: cube supernova', ['NEP CUB MER MER MER MER MER MER', 'MER MER MER CUB', 2, 'PLU', 0, 2]],
  ['ANC', 'cube siphon', ['CUB NEP NEP PLU PLU PLU PLU MER MER MER MER', 'PLU MER', 2, 'PLU', 0, 2]],
  ['ANC', 'mercury rush', ['MER MER MER CUB MER MER MER', 'MER MER MER CUB', 2, 'PLU', 0, 2]],
  ['ANC', 'cube stack', ['CUB CUB CUB', 'CUB MER PLU', 2, 'PLU', 0, 2]],
  ['ANC', 'big economy siphon', ['NEP NEP NEP CUB PLU PLU PLU PLU MER MER MER MER', 'PLU MER', 2, 'PLU', 0, 2]],
  ['ANC', 'vortex', ['NEP NEP CUB MER MER PLU PLU SPI QUA SOL', 'MER PLU', 2, 'PLU', 0, 2]],
  ['ANC', 'black hole economy', ['NEP NEP NEP NEP PLU PLU PLU PLU MER MER MER MER', 'SOL PLU MER NEP', 2, 'PLU', 0, 3]],
  ['ANC', 'plan: reach black hole', ['NEP NEP NEP PLU PLU PLU SOL MER MER MER', 'SOL', 2, 'PLU', 0, 4]],
  ['ANC', 'cube black hole', ['CUB NEP NEP NEP NEP PLU PLU PLU PLU MER MER MER MER', 'PLU MER NEP', 2, 'PLU', 0, 3]],
  ['ANC', 'plan: spirals into mercury', ['SPI SPI SPI', 'MER', 2, 'PLU', 0, 2]],
  ['ANC', 'plan: quantum snowball', ['CUB QUA NEP CUB', 'QUA NEP CUB SOL', 2, 'PLU', 0, 2]],
  ['ANC', 'solar grids', ['SOL SOL CUB PLU PLU PLU', 'MER PLU', 2, 'PLU', 0, 2]],
];

/**
 * The strongest mix of lines found for each matchup ('HUM-XEN' = Human
 * against Xenite), with each line's share of the mix. Found by playing
 * millions of games between lines under the rules in expertRules.ts.
 */
export const STRATEGY_LINES: Readonly<
  Record<string, ReadonlyArray<readonly [number, LineData]>>
> = {
  'ANC-ANC': [
    [0.19, ['MER PLU SOL MER PLU SOL', 'MER SOL PLU MER', 2, 'QUA', 0, 2]],
    [0.19, ['MER MER MER CUB MER MER MER MER MER MER MER MER MER MER MER MER', 'QUA NEP CUB', 3, 'PLU', 0, 2]],
    [0.14, ['CUB CUB QUA QUA CUB CUB CUB QUA QUA CUB QUA CUB', 'MER PLU', 4, 'QUA', 2, 2]],
    [0.14, ['NEP NEP NEP PLU PLU PLU NEP NEP MER PLU NEP PLU MER', 'MER PLU', 6, 'SPI', 0, 0]],
    [0.12, ['NEP NEP PLU NEP NEP NEP NEP', 'MER PLU', 3, 'CUB', 2, 1]],
    [0.12, ['NEP NEP PLU PLU PLU NEP PLU MER PLU PLU NEP NEP NEP MER', 'MER PLU', 3, 'SPI', 0, 1]],
    [0.08, ['NEP NEP PLU PLU PLU PLU PLU NEP NEP PLU NEP NEP PLU PLU PLU PLU', 'MER PLU', 6, 'SPI', 0, 0]],
  ],
  'ANC-CEN': [
    [0.44, ['NEP NEP PLU PLU PLU NEP NEP PLU NEP NEP PLU PLU PLU PLU NEP', 'NEP PLU NEP', 3, 'MER', 0, 3]],
    [0.29, ['MER MER MER SOL MER MER MER MER MER MER MER MER MER NEP MER MER', 'QUA NEP PLU QUA', 6, 'CUB', 2, 1]],
    [0.24, ['NEP PLU NEP PLU PLU NEP NEP PLU PLU PLU PLU PLU PLU PLU PLU', 'MER PLU MER MER', 5, 'SOL', 0, 4]],
  ],
  'ANC-HUM': [
    // These copy Human ships with Simulacrum. The same idea made Ancient weaker
    // against Centaur and Xenite, so there are none for them.
    [0.17, ['CUB CUB CUB QUA CUB GUA QUA CUB QUA SCI GUA COM NEP BAT', 'NEP TAC', 6, 'PLU', 0, 2]],
    [0.17, ['NEP DEF NEP PLU TAC PLU FRI TAC SOL INT MER NEP', 'MER COM', 3, 'PLU', 0, 2]],
    [0.17, ['CAR NEP NEP PLU PLU NEP PLU CAR CAR NEP QUA NEP CUB SOL NEP', 'INT SPI TAC', 5, 'SOL', 0, 3]],
    [0.17, ['NEP ORB TAC NEP TAC NEP PLU FIG PLU FRI SCI SOL MER SOL SPI', 'STA INT CAR', 0, 'SOL', 0, 2]],
    [0.17, ['NEP NEP PLU PLU PLU NEP NEP NEP NEP CAR CAR CAR CAR TAC TAC', 'CAR CAR TAC', 5, 'PLU', 1, 2]],
    [0.17, ['NEP NEP TAC NEP PLU PLU FRI SCI SOL MER SOL NEP CAR NEP EAR', 'STA INT SPI', 2, 'PLU', 0, 2]],
    [0.37, ['MER', 'MER', 0, 'SPI', 2, 1]],
    [0.35, ['NEP NEP PLU PLU PLU NEP NEP PLU PLU PLU PLU', 'MER MER', 5, 'QUA', 0, 4]],
    [0.11, ['MER', 'MER', 1, 'SPI', 2, 2]],
    [0.09, ['CUB CUB CUB QUA QUA CUB MER', 'MER', 3, 'SOL', 2, 0]],
    [0.04, ['NEP NEP NEP SPI SPI PLU NEP PLU PLU PLU NEP PLU PLU PLU', 'MER MER', 6, 'SOL', 0, 4]],
    [0.03, ['MER MER', 'MER', 6, 'SOL', 1, 4]],
  ],
  'ANC-XEN': [
    [0.31, ['MER MER MER MER MER MER MER MER MER MER MER MER MER MER MER', 'CUB QUA CUB NEP', 6, 'QUA', 2, 4]],
    [0.26, ['MER SOL MER MER MER MER MER MER MER MER MER MER MER MER SOL MER', 'CUB QUA CUB NEP', 6, 'SOL', 1, 1]],
    [0.2, ['NEP NEP NEP PLU PLU PLU NEP NEP NEP PLU PLU PLU PLU NEP PLU NEP', 'PLU MER MER', 6, 'SOL', 1, 1]],
    [0.09, ['MER MER MER MER MER MER MER MER MER MER MER MER MER MER', 'CUB CUB NEP CUB', 6, 'QUA', 2, 4]],
    [0.07, ['NEP NEP PLU NEP PLU PLU PLU NEP', 'PLU MER MER', 1, 'SPI', 0, 1]],
    [0.04, ['MER SOL MER MER MER MER MER MER MER MER MER MER MER SPI QUA MER', 'SPI QUA CUB PLU', 6, 'QUA', 1, 3]],
    [0.03, ['NEP NEP PLU NEP PLU PLU NEP MER', 'PLU MER', 0, 'MER', 0, 2]],
  ],
  'CEN-ANC': [
    [0.46, ['VIG VIG VIG VIG FEA WIS POW VIG FEA LEG FUR EQU VIG FAM', 'FAM', 3, 'WIS', 1, 0]],
    [0.24, ['VIG LEG TER TER LEG ANG TER POW TER LEG LEG POW EQU', 'DOM TER RED DES', 2, 'ANG', 1, 0]],
    [0.13, ['VIG VIG VIG VIG VIG ANG POW LEG ANG EQU TER FUR WIS FAM', 'ANG FAM FAM FEA', 3, 'ENT', 0, 0]],
    [0.12, ['FUR VIG VIG VIG FAM TER VIG VIG KNO VIG VIG POW POW POW', 'DES', 4, 'FAM', 0, 0]],
    [0.06, ['FUR RED FUR DOM FUR POW FAM LEG FUR WIS DOM FUR VIG RED VIG RED', 'ENT KNO RED', 2, 'POW', 0, 0]],
  ],
  'CEN-CEN': [
    [0.59, ['VIG VIG VIG VIG VIG DOM EQU VIG VIG VIG VIG POW POW VIG DOM EQU', 'EQU DES VIG DOM', 2, 'FAM', 1, 0]],
    [0.26, ['LEG FUR FUR FUR FUR FUR FUR FUR FUR FUR FUR FUR FUR FUR FEA DOM', 'FAM TER ENT', 2, 'DES', 1, 0]],
    [0.14, ['VIG TER VIG VIG VIG DOM VIG VIG POW DOM VIG POW POW VIG VIG DOM', 'DOM DES DOM', 2, 'FAM', 1, 0]],
  ],
  'CEN-HUM': [
    [0.4, ['FUR FUR FUR FUR FUR FUR FUR POW FUR FUR LEG FAM DES FUR KNO', 'WIS RED TER FEA', 2, 'ANG', 0, 0]],
    [0.15, ['VIG VIG VIG TER VIG TER VIG TER ANG VIG TER VIG VIG VIG DES', 'FEA', 3, 'FEA', 1, 0]],
    [0.15, ['VIG VIG VIG VIG FAM VIG KNO VIG VIG DOM POW DOM FAM POW POW DES', 'ANG', 1, 'FAM', 2, 0]],
    [0.11, ['VIG VIG VIG VIG DES', 'FEA', 3, 'FAM', 0, 0]],
    [0.08, ['VIG VIG VIG DOM VIG KNO VIG VIG FEA FAM VIG ANG POW POW POW DES', 'ANG', 1, 'FAM', 0, 0]],
    [0.06, ['VIG VIG WIS VIG FAM VIG KNO VIG ANG VIG VIG FEA POW DES', 'ANG DOM', 3, 'FAM', 2, 0]],
  ],
  'CEN-XEN': [
    [0.4, ['VIG VIG VIG VIG VIG VIG TER LEG VIG KNO VIG DOM VIG POW EQU POW', 'DOM KNO DOM TER', 1, 'FAM', 2, 0]],
    [0.32, ['VIG VIG POW KNO DOM POW POW VIG VIG VIG VIG POW', 'ANG DOM TER', 3, 'FAM', 1, 0]],
    [0.13, ['VIG VIG VIG VIG TER VIG POW KNO VIG KNO POW VIG VIG WIS DOM', 'DOM', 2, 'FAM', 2, 0]],
    [0.1, ['VIG VIG VIG VIG TER VIG VIG VIG KNO VIG VIG DOM VIG POW POW', 'DOM LEG', 0, 'FAM', 2, 0]],
    [0.05, ['VIG POW', 'FUR ANG', 0, 'FUR', 2, 0]],
  ],
  'HUM-ANC': [
    [0.37, ['ORB CAR CAR BAT DEF DEF DRE CAR FRI', 'TAC', 5, 'CAR', 1, 0]],
    [0.2, ['CAR DEF CAR FIG SCI SCI LEV FRI FRI DEF FRI DEF FIG', 'SCI SCI FRI ORB', 0, 'LEV', 1, 0]],
    [0.16, ['CAR FRI TAC STA INT CAR INT DRE CAR CAR CAR SCI FRI INT CAR', 'SCI FRI ORB', 2, 'INT', 2, 0]],
    [0.1, ['CAR CAR CAR SCI SCI LEV FRI FRI FRI FIG FRI FRI SCI DEF GUA', 'SCI GUA COM ORB', 3, 'FRI', 1, 0]],
    [0.08, ['CAR TAC FIG INT FRI SCI DRE DEF FIG DEF', 'ORB LEV COM STA', 2, 'INT', 0, 0]],
    [0.08, ['CAR ORB CAR DEF CAR DRE', 'TAC', 5, 'FRI', 1, 0]],
  ],
  'HUM-CEN': [
    [0.34, ['CAR CAR DEF TAC INT DEF FRI', 'TAC DRE GUA LEV', 3, 'TAC', 0, 0]],
    [0.26, ['ORB CAR CAR COM DRE DEF', 'TAC', 3, 'ORB', 1, 0]],
    [0.12, ['CAR CAR ORB BAT GUA LEV GUA FIG GUA DRE', 'FRI SCI COM', 3, 'STA', 1, 0]],
    [0.11, ['CAR DEF CAR STA SCI LEV STA FRI FRI DEF FRI DEF FRI TAC GUA STA', 'GUA', 0, 'STA', 1, 0]],
    [0.09, ['CAR CAR STA SCI SCI LEV FIG GUA GUA FRI GUA GUA GUA DRE GUA FRI', 'FRI SCI', 3, 'FRI', 1, 0]],
    [0.05, ['CAR TAC FIG FIG FRI TAC SCI LEV DEF FIG FRI', 'ORB STA STA', 3, 'STA', 2, 0]],
  ],
  'HUM-HUM': [
    [0.35, ['ORB CAR CAR CAR COM DEF DRE COM', 'TAC', 3, 'ORB', 1, 0]],
    [0.17, ['CAR GUA CAR CAR ORB CAR SCI COM CAR CAR CAR FIG SCI CAR CAR ORB', 'COM DRE EAR SCI', 3, 'DEF', 1, 0]],
    [0.12, ['CAR TAC INT SCI SCI CAR COM BAT SCI BAT SCI STA LEV', 'FRI DRE GUA FRI', 6, 'FRI', 2, 0]],
    [0.11, ['CAR DEF DEF COM DRE', 'TAC TAC', 2, 'FRI', 0, 0]],
    [0.1, ['CAR TAC FIG INT FRI SCI DRE DEF FIG DEF', 'ORB LEV COM STA', 2, 'INT', 0, 0]],
    [0.04, ['CAR TAC FRI INT SCI INT TAC BAT EAR ORB EAR SCI INT SCI TAC CAR', 'FRI DRE GUA ORB', 6, 'DRE', 2, 0]],
    [0.04, ['ORB CAR CAR CAR COM DEF DEF DRE', 'TAC', 3, 'TAC', 1, 0]],
    [0.03, ['CAR ORB CAR CAR ORB CAR SCI CAR CAR CAR SCI CAR CAR CAR LEV CAR', 'CAR DRE GUA CAR', 3, 'LEV', 1, 0]],
  ],
  'HUM-XEN': [
    [0.29, ['CAR CAR TAC FRI TAC SCI FIG DRE EAR CAR TAC SCI TAC DRE FRI FRI', 'SCI DEF', 3, 'ORB', 1, 0]],
    [0.14, ['CAR CAR FRI', 'TAC FIG', 3, 'EAR', 1, 0]],
    [0.14, ['CAR ORB ORB CAR CAR DEF COM DRE', 'TAC', 1, 'LEV', 1, 0]],
    [0.11, ['CAR ORB CAR DEF ORB CAR COM DRE', 'TAC FIG FIG DEF', 1, 'LEV', 1, 0]],
    [0.09, ['ORB ORB CAR CAR COM DRE', 'TAC', 4, 'ORB', 1, 0]],
    [0.08, ['CAR ORB CAR ORB ORB CAR CAR ORB ORB CAR SCI CAR CAR CAR DRE', 'BAT', 6, 'LEV', 1, 0]],
    [0.07, ['CAR DEF DEF COM DRE', 'TAC BAT ORB', 2, 'TAC', 0, 0]],
    [0.04, ['CAR ORB CAR CAR COM DRE', 'TAC FIG', 3, 'DEF', 1, 0]],
  ],
  'XEN-ANC': [
    [0.32, ['BUG ZEN XEN QUE CHR ZEN CHR ANT ZEN DSW DSW ZEN AAR DSW SAC', 'DSW', 4, 'QUE', 1, 0]],
    [0.31, ['BUG ZEN QUE XEN CHR CHR ANT DSW AAR DSW ZEN AAR AAR AAR SAC AAR', 'ASF', 4, 'AAR', 1, 0]],
    [0.18, ['AAR ZEN ZEN BUG ASF CHR EVO ZEN BUG HVE', 'HEL HEL', 0, 'ZEN', 0, 0]],
    [0.16, ['ZEN BUG BUG CHR QUE BUG', 'HVE ZEN EVO HEL', 2, 'HEL', 1, 0]],
  ],
  'XEN-CEN': [
    [0.43, ['ZEN BUG CHR SAC QUE SAC SAC SAC SAC CHR SAC EVO OXF SAC ZEN SAC', 'HVE MAN CHR AAR', 3, 'ANT', 0, 0]],
    [0.24, ['XEN ASF XEN EVO XEN XEN ASF EVO XEN ASF XEN XEN ASF XEN XEN ASF', 'AAR ANT', 2, 'ASF', 2, 0]],
    [0.16, ['ZEN BUG CHR SAC QUE SAC SAC SAC XEN SAC BUG BUG XEN', 'HVE ZEN CHR BUG', 3, 'ANT', 0, 0]],
    [0.15, ['BUG ZEN QUE CHR DSW DSW OXF XEN OXF ANT SAC CHR SAC SAC SAC SAC', 'HVE ZEN CHR', 6, 'MAN', 1, 0]],
  ],
  'XEN-HUM': [
    [0.28, ['ANT ANT SAC ANT ANT SAC AAR ANT AAR AAR AAR ANT SAC AAR AAR', 'OXF QUE HEL BUG', 0, 'MAN', 0, 0]],
    [0.15, ['XEN ASF XEN XEN ASF EVO EVO', 'AAR', 0, 'AAR', 2, 0]],
    [0.13, ['ZEN CHR ZEN BUG SAC BUG BUG BUG MAN HVE MAN MAN AAR HEL ZEN', 'OXF OXF SAC HVE', 3, 'XEN', 2, 0]],
    [0.13, ['ZEN CHR ZEN SAC BUG BUG BUG BUG HVE CHR EVO HVE BUG EVO', 'OXF MAN ANT', 5, 'SAC', 0, 0]],
    [0.12, ['ZEN CHR ZEN SAC BUG BUG BUG HVE OXF CHR ZEN ASF CHR ZEN SAC XEN', 'AAR DSW ANT HVE', 3, 'SAC', 1, 0]],
    [0.07, ['ZEN BUG BUG CHR QUE BUG', 'HVE ZEN EVO HEL', 2, 'HEL', 1, 0]],
    [0.06, ['BUG ZEN QUE CHR DSW ASF SAC SAC SAC DSW SAC SAC DSW OXF SAC ASF', 'HVE ZEN CHR CHR', 3, 'MAN', 1, 0]],
    [0.05, ['ANT ANT SAC AAR ANT ZEN AAR MAN DSW ANT EVO SAC BUG ANT ANT', 'MAN ANT BUG', 0, 'AAR', 0, 0]],
  ],
  'XEN-XEN': [
    [0.34, ['XEN ASF XEN XEN ASF EVO EVO', 'AAR', 0, 'AAR', 2, 0]],
    [0.22, ['AAR ANT AAR ZEN AAR ANT AAR ANT AAR ANT ZEN BUG BUG ANT ANT BUG', 'EVO CHR', 1, 'ANT', 0, 0]],
    [0.18, ['ZEN BUG CHR ZEN QUE DSW ZEN SAC BUG CHR BUG', 'HVE MAN', 5, 'ANT', 1, 0]],
    [0.17, ['ZEN BUG CHR QUE ZEN HVE BUG HVE HEL QUE ANT HVE QUE HVE MAN', 'HEL AAR OXF', 4, 'OXF', 0, 0]],
    [0.07, ['ZEN BUG CHR ZEN QUE DSW ZEN DSW BUG BUG', 'HVE MAN', 5, 'ASF', 1, 0]],
  ],
};

/**
 * How often winning players drew each ship when they could afford it, by
 * stage of game (turns 1-2, 3-4, 5-6, 7-9, 10-13, 14+). Counted over
 * finished games, with nothing kept about who played them.
 */
export const DRAW_RATES: Readonly<
  Record<BotSpeciesId, ReadonlyArray<Readonly<Record<string, number>>>>
> = {
  HUM: [
    {
      DEF: 0.089, FIG: 0.091, COM: 0.01, INT: 0.01, ORB: 0.573, CAR: 0.364,
      STA: 0.006, FRI: 0.009, TAC: 0.008, GUA: 0.004,
    },
    {
      DEF: 0.15, FIG: 0.078, COM: 0.061, INT: 0.017, ORB: 0.345, CAR: 0.527,
      STA: 0.025, FRI: 0.021, TAC: 0.027, GUA: 0.166, SCI: 0.447, BAT: 0.32,
    },
    {
      DEF: 0.174, FIG: 0.078, COM: 0.114, INT: 0.032, ORB: 0.202, CAR: 0.41,
      FRI: 0.031, TAC: 0.047, STA: 0.099, GUA: 0.122, BAT: 0.325, SCI: 0.36,
      DRE: 0.883,
    },
    {
      DEF: 0.234, FIG: 0.111, COM: 0.097, INT: 0.067, ORB: 0.154, CAR: 0.333,
      STA: 0.154, FRI: 0.055, TAC: 0.097, GUA: 0.07, EAR: 0.013, BAT: 0.211,
      SCI: 0.379, DRE: 0.93, LEV: 0.505,
    },
    {
      DEF: 0.271, FIG: 0.13, COM: 0.107, INT: 0.08, ORB: 0.158, CAR: 0.308,
      FRI: 0.07, TAC: 0.124, BAT: 0.193, EAR: 0.041, STA: 0.202, GUA: 0.075,
      SCI: 0.338, DRE: 0.53, LEV: 0.865,
    },
    {
      DEF: 0.44, FIG: 0.289, COM: 0.171, INT: 0.07, ORB: 0.319, CAR: 0.445,
      STA: 0.197, FRI: 0.093, TAC: 0.104, GUA: 0.099, SCI: 0.183, BAT: 0.348,
      EAR: 0.067, DRE: 0.17, LEV: 0.3,
    },
  ],
  XEN: [
    {
      XEN: 0.072, ANT: 0.17, MAN: 0.004, EVO: 0.051, HEL: 0.006, BUG: 0.516,
      ASF: 0.009, ZEN: 0.742, DSW: 0.004, SAC: 0.035, QUE: 0.004,
    },
    {
      XEN: 0.064, ANT: 0.208, MAN: 0.019, EVO: 0.1, HEL: 0.023, BUG: 0.453,
      ZEN: 0.66, DSW: 0.034, AAR: 0.011, OXF: 0.126, ASF: 0.145, SAC: 0.195,
      CHR: 0.369,
    },
    {
      XEN: 0.066, ANT: 0.214, MAN: 0.061, EVO: 0.071, HEL: 0.072, BUG: 0.271,
      ZEN: 0.475, DSW: 0.058, AAR: 0.015, SAC: 0.157, QUE: 0.205, CHR: 0.469,
      OXF: 0.203, ASF: 0.232,
    },
    {
      XEN: 0.133, ANT: 0.237, MAN: 0.108, EVO: 0.052, HEL: 0.074, BUG: 0.196,
      ZEN: 0.448, DSW: 0.108, AAR: 0.026, OXF: 0.129, ASF: 0.152, SAC: 0.099,
      QUE: 0.349, CHR: 0.438, HVE: 0.62,
    },
    {
      XEN: 0.192, ANT: 0.309, MAN: 0.145, EVO: 0.073, HEL: 0.102, BUG: 0.196,
      ZEN: 0.323, DSW: 0.119, AAR: 0.015, SAC: 0.093, QUE: 0.29, CHR: 0.257,
      HVE: 0.47, ASF: 0.111, OXF: 0.125,
    },
    {
      XEN: 0.288, ANT: 0.342, MAN: 0.223, EVO: 0.146, HEL: 0.253, BUG: 0.303,
      ZEN: 0.301, DSW: 0.067, AAR: 0.021, OXF: 0.223, ASF: 0.077, SAC: 0.084,
      QUE: 0.195, CHR: 0.258, HVE: 0.262,
    },
  ],
  CEN: [
    {
      FEA: 0.035, ANG: 0.103, EQU: 0.019, WIS: 0.022, VIG: 0.792, FAM: 0.024,
      LEG: 0.145, FUR: 0.163, KNO: 0.001, ENT: 0.001, RED: 0.005, POW: 0.007,
    },
    {
      FEA: 0.098, ANG: 0.279, EQU: 0.037, WIS: 0.08, VIG: 0.571, FAM: 0.054,
      TER: 0.014, LEG: 0.148, FUR: 0.231, RED: 0.001, POW: 0.207,
    },
    {
      FEA: 0.223, ANG: 0.429, EQU: 0.063, WIS: 0.124, VIG: 0.34, FAM: 0.156,
      LEG: 0.161, TER: 0.04, FUR: 0.183, KNO: 0.019, ENT: 0.013, RED: 0.046,
      POW: 0.347,
    },
    {
      FEA: 0.364, ANG: 0.573, EQU: 0.05, WIS: 0.18, VIG: 0.184, FAM: 0.236,
      TER: 0.055, RED: 0.025, LEG: 0.179, KNO: 0.056, FUR: 0.163, ENT: 0.038,
      POW: 0.301, DOM: 0.281, DES: 0.159,
    },
    {
      FEA: 0.499, ANG: 0.484, EQU: 0.05, WIS: 0.157, VIG: 0.194, FAM: 0.486,
      LEG: 0.149, TER: 0.071, KNO: 0.066, RED: 0.025, FUR: 0.133, ENT: 0.007,
      POW: 0.149, DOM: 0.245, DES: 0.253,
    },
    {
      FEA: 0.878, ANG: 0.483, EQU: 0.099, WIS: 0.149, VIG: 0.189, FAM: 0.502,
      LEG: 0.167, TER: 0.089, KNO: 0.077, RED: 0.039, FUR: 0.113, ENT: 0.011,
      POW: 0.123, DOM: 0.295, DES: 0.256,
    },
  ],
  ANC: [
    {
      PLU: 0.058, MER: 0.135, QUA: 0.167, SPI: 0.021, NEP: 0.633, SOL: 0.06,
      CUB: 0.402,
    },
    {
      PLU: 0.125, MER: 0.185, QUA: 0.208, SPI: 0.085, NEP: 0.507, SOL: 0.062,
      CUB: 0.355,
    },
    {
      PLU: 0.3, MER: 0.216, QUA: 0.207, SPI: 0.11, NEP: 0.322, SOL: 0.082,
      CUB: 0.295,
    },
    {
      PLU: 0.424, MER: 0.344, QUA: 0.183, SPI: 0.105, NEP: 0.344, SOL: 0.075,
      CUB: 0.202,
    },
    {
      PLU: 0.553, MER: 0.445, QUA: 0.201, SPI: 0.104, NEP: 0.26, SOL: 0.151,
      CUB: 0.18,
    },
    {
      PLU: 0.517, MER: 0.676, QUA: 0.234, SPI: 0.081, NEP: 0.264, SOL: 0.283,
      CUB: 0.228,
    },
  ],
};
