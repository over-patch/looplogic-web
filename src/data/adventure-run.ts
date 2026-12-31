// A curated, valid example route, not a simulation of the app's random draw.
// IDs, tiers and upgrade prerequisites: looplogic/src/features/looplogic/data/buffs.ts.
export const adventureBuffs = {
 lines: { id: 'B_CORRECT_LINES_START_LV1', tier: 1, mark: '⌁', ja: '正解線スタート', en: 'Correct Lines Start', ko: '정답선 스타트' },
 lines2: { id: 'B_CORRECT_LINES_START_LV2', tier: 2, mark: '⌁', ja: '正解線スタート Lv2', en: 'Correct Lines Start Lv2', ko: '정답선 스타트 Lv2' },
 hints: { id: 'B_EXTRA_HINT_LV1', tier: 1, mark: '3', ja: '追加ヒントスタート', en: 'Extra Hints Start', ko: '추가 힌트 스타트' },
 shield: { id: 'B_MISS_WARNING_LV1', tier: 2, mark: '×', ja: 'ミス防止シールド', en: 'Mistake Prevention Shield', ko: '미스 방지 실드' },
 auto: { id: 'B_AUTO_CORRECT_LINE_LV1', tier: 2, mark: '⌁', ja: 'オート正解線', en: 'Auto Correct Line', ko: '오토 정답선' },
 smaller: { id: 'B_BOARD_SIZE_DOWN_LV1', tier: 4, mark: '↘', ja: '盤面サイズ縮小', en: 'Board Size Reduction', ko: '보드 크기 축소' },
 hints2: { id: 'B_EXTRA_HINT_LV2', tier: 2, mark: '3', ja: '追加ヒントスタート Lv2', en: 'Extra Hints Start Lv2', ko: '추가 힌트 스타트 Lv2' },
} as const;
export type AdventureBuffKey = keyof typeof adventureBuffs;
export const adventureRun: { options: AdventureBuffKey[]; pick: AdventureBuffKey; build: AdventureBuffKey[]; title: [string,string,string]; reason: [string,string,string]; effect: [string,string,string] }[] = [
 { options: ['lines','hints','shield'], pick: 'lines', build: ['lines'], title: ['最初の一手を、速く。','Get a head start.','첫 수를 빠르게'], reason: ['今回は、正解線スタートを選択。最初から置かれる正解線を足がかりに、1問目を解いていく。','This run starts with Correct Lines Start. Use the prefilled correct lines to get moving on the first puzzle.','먼저 정답선 스타트를 골라요. 미리 그어진 선을 단서로 첫 문제를 풀어 보세요.'], effect: ['開始時に、一部の正解線を配置。','Some correct lines are placed at the start.','일부 정답선이 그어진 상태로 시작해요.'] },
 { options: ['hints','lines2','auto'], pick: 'lines2', build: ['lines2'], title: ['さっきの選択が、次の強みに。','Your first pick opens an upgrade.','첫 선택이 열어 준 기회'], reason: ['正解線スタートを持っているので、Lv2が候補に。今回は別のバフを増やすより、開始時の助けを強化する。','Because you picked Correct Lines Start, Lv2 can now appear. This time, upgrade your head start instead of adding another effect.','정답선 스타트가 있어서 Lv2가 후보로 나왔어요. 이번에는 시작할 때 주어지는 선을 늘려 볼게요.'], effect: ['Lv2が元のバフと入れ替わり、正解線の配置を強化。','Lv2 replaces the original buff with a stronger head start.','기존 버프가 Lv2로 바뀌고 정답선이 더 많이 표시돼요.'] },
 { options: ['auto','shield','hints'], pick: 'hints', build: ['lines2','hints'], title: ['線に、数字の手がかりを重ねる。','Add clues to your head start.','숫자 힌트도 더해 볼까요?'], reason: ['今度は追加ヒントスタートを選択。持ち越した正解線スタート Lv2に、隠れた数字を明かす効果が加わる。','Pick Extra Hints Start next. It reveals hidden numbers alongside the correct lines from the Lv2 buff you carried forward.','이번에는 추가 힌트 스타트를 골라요. 정답선 스타트 Lv2에 더해 숨겨진 숫자도 일부 볼 수 있어요.'], effect: ['正解線＋追加の数字。2つの効果で次の盤面へ。','Correct lines plus extra clues. Two effects for the next puzzle.','정답선과 숫자 힌트를 함께 가지고 다음 문제로 가요.'] },
 { options: ['smaller','hints2','shield'], pick: 'smaller', build: ['lines2','hints','smaller'], title: ['育てた組み合わせで、最後の一問へ。','Bring your build to the final stage.','마지막 스테이지에 도전!'], reason: ['最後は盤面サイズ縮小を選択。線と数字の助けを保ったまま、小さくなった盤面で合計タイムの短縮を狙う。','Finish with Board Size Reduction. Keep your lines and clues, take on a smaller board, and aim for a faster total time.','마지막은 보드 크기 축소예요. 선과 숫자 힌트를 그대로 가지고 더 작은 보드에서 기록 단축에 도전해요.'], effect: ['持ち越した効果＋盤面縮小で、最終ステージに挑む。','Your existing effects plus a smaller board for the final stage.','지금까지 모은 버프에 보드 크기 축소까지 더해 마지막 문제를 풀어요.'] },
];
