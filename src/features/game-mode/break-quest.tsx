import { useState, useCallback } from 'react';
import { PixelCard } from '@/components/pixel-card';
import { PixelButton } from '@/components/pixel-button';
import { useGameStore } from '@/stores/game-store';
import { XP_REWARDS } from '@/utils/constants';
import type { QuestNode } from '@/types';
import styles from './break-quest.module.css';

interface BreakQuestProps {
  readonly onEnd: () => void;
}

const QUEST_TREE: Record<string, QuestNode> = {
  start: {
    id: 'start',
    text: 'You find yourself in a dungeon of eternal sitting. Your HP is low! What do you do?',
    choices: [
      { text: 'Stand up and explore', nextId: 'stand' },
      { text: 'Stretch in your chair', nextId: 'chair-stretch' },
    ],
    xpReward: 0,
  },
  stand: {
    id: 'stand',
    text: 'You stand up! The blood flows back to your legs. A path splits before you.',
    choices: [
      { text: 'Walk to the window (20 steps)', nextId: 'walk' },
      { text: 'Do 5 squats', nextId: 'squats' },
    ],
    activity: 'Stand up from your chair!',
    xpReward: 3,
  },
  'chair-stretch': {
    id: 'chair-stretch',
    text: 'You stretch your arms high above your head. Your spine tingles with relief!',
    choices: [
      { text: 'Roll your shoulders', nextId: 'shoulders' },
      { text: 'Twist your torso', nextId: 'twist' },
    ],
    activity: 'Stretch your arms up high and hold for 10 seconds!',
    xpReward: 3,
  },
  walk: {
    id: 'walk',
    text: 'You walked to the window! Fresh air fills your lungs. You feel renewed!',
    choices: [
      { text: 'Take deep breaths (3x)', nextId: 'breathe' },
      { text: 'Look at something 20ft away', nextId: 'eye-rest' },
    ],
    activity: 'Walk to the nearest window or door! (20 steps)',
    xpReward: 5,
  },
  squats: {
    id: 'squats',
    text: 'Power surges through your legs! You defeated the Stiffness Monster!',
    choices: [
      { text: 'Victory dance!', nextId: 'victory' },
    ],
    activity: 'Do 5 squats now!',
    xpReward: 5,
  },
  shoulders: {
    id: 'shoulders',
    text: 'Your shoulders crack with satisfaction. The tension demon is vanquished!',
    choices: [
      { text: 'Celebrate!', nextId: 'victory' },
    ],
    activity: 'Roll your shoulders forward 5x and backward 5x!',
    xpReward: 3,
  },
  twist: {
    id: 'twist',
    text: 'You twist left, then right. The Frozen Spine curse is broken!',
    choices: [
      { text: 'Continue the adventure!', nextId: 'victory' },
    ],
    activity: 'Gently twist your torso left and right, hold each for 5 seconds!',
    xpReward: 3,
  },
  breathe: {
    id: 'breathe',
    text: 'Deep breaths restore your mana! You feel your mind clearing.',
    choices: [
      { text: 'Return victorious!', nextId: 'victory' },
    ],
    activity: 'Take 3 deep breaths: inhale 4s, hold 4s, exhale 4s!',
    xpReward: 3,
  },
  'eye-rest': {
    id: 'eye-rest',
    text: 'Your eyes relax as they focus on the distance. Vision restored!',
    choices: [
      { text: 'Quest complete!', nextId: 'victory' },
    ],
    activity: 'Look at something 20+ feet away for 20 seconds!',
    xpReward: 3,
  },
  victory: {
    id: 'victory',
    text: 'QUEST COMPLETE! You have defeated the Sedentary Dragon and restored your health!',
    choices: [],
    xpReward: 5,
  },
};

export function BreakQuest({ onEnd }: BreakQuestProps) {
  const [currentNodeId, setCurrentNodeId] = useState('start');
  const [totalXpEarned, setTotalXpEarned] = useState(0);
  const { addXp, endGame } = useGameStore();

  const currentNode = QUEST_TREE[currentNodeId];

  const handleChoice = useCallback((nextId: string) => {
    const node = QUEST_TREE[nextId];
    if (node) {
      setTotalXpEarned((prev) => prev + (node.xpReward ?? 0));
      setCurrentNodeId(nextId);
    }
  }, []);

  const handleFinish = useCallback(() => {
    const totalXp = totalXpEarned + XP_REWARDS.breakQuestCompleted;
    addXp(totalXp);
    endGame();
    onEnd();
  }, [totalXpEarned, addXp, endGame, onEnd]);

  if (!currentNode) return null;

  const isEnd = currentNode.choices.length === 0;

  return (
    <div className={styles.breakQuest}>
      <div className={styles.header}>
        <span className={styles.title}>BREAK QUEST</span>
        <PixelButton onClick={handleFinish} variant="ghost" size="small">
          [QUIT]
        </PixelButton>
      </div>

      <PixelCard highlighted={!!currentNode.activity}>
        <div className={styles.storyText}>{currentNode.text}</div>

        {currentNode.activity && (
          <div className={styles.activityBox}>
            <span className={styles.activityLabel}>{'>>>'} ACTION: </span>
            {currentNode.activity}
          </div>
        )}
      </PixelCard>

      <div className={styles.choices}>
        {currentNode.choices.map((choice) => (
          <PixelButton
            key={choice.nextId}
            onClick={() => handleChoice(choice.nextId)}
            variant="secondary"
            fullWidth
            size="small"
          >
            {choice.text}
          </PixelButton>
        ))}
      </div>

      {isEnd && (
        <div className={styles.endSection}>
          <div className={styles.xpDisplay}>+{totalXpEarned + XP_REWARDS.breakQuestCompleted} XP</div>
          <PixelButton onClick={handleFinish} size="large">
            CLAIM REWARD!
          </PixelButton>
        </div>
      )}

      <div className={styles.xpCounter}>XP: {totalXpEarned}</div>
    </div>
  );
}
