import { useAppStore } from '../store/appStore';
import type { LessonTab } from '../types';

export type AIAction =
  | { type: 'open_lesson'; parameters: { lessonId: number; level?: string; section?: string } }
  | { type: 'open_section'; parameters: { section: LessonTab } }
  | { type: 'highlight_word'; parameters: { word: string } }
  | { type: 'start_quiz'; parameters: {} }
  | { type: 'teach_items'; parameters: { section: 'vocab' | 'kanji' | 'listen' | 'quiz' | 'reading' | 'grammar', items: Array<{ id: string | number; explanation: string }> } }
  | { type: 'play_listening'; parameters: { trackId: string | number } };

export function useAIExecutor() {
  const { openLesson, setCurrentTab, setHighlightedItemId, startPresentation, setTriggerListeningAudio } = useAppStore();

  const executeActions = async (actions: AIAction[]) => {
    if (!actions || !Array.isArray(actions)) return;

    for (const action of actions) {
      try {
        switch (action.type) {
          case 'open_lesson': {
            if (action.parameters?.lessonId) {
              await openLesson(
                action.parameters.lessonId, 
                action.parameters.level?.toLowerCase(),
                action.parameters.section?.toLowerCase()
              );
            }
            break;
          }
          case 'open_section': {
            if (action.parameters?.section) {
              setCurrentTab(String(action.parameters.section).toLowerCase() as any);
            }
            break;
          }
          case 'highlight_word': {
            if (action.parameters?.word) {
              // Try to find the word in the current lesson's vocabulary to get its exact ID if applicable,
              // or just use the word string as the highlight ID. Our components can match against it.
              setHighlightedItemId(action.parameters.word);
            }
            break;
          }
          case 'start_quiz': {
            setCurrentTab('quiz');
            break;
          }
          case 'teach_items': {
            if (action.parameters?.section && action.parameters?.items) {
              startPresentation(action.parameters.section, action.parameters.items);
            }
            break;
          }
          case 'play_listening': {
            const params: any = action.parameters || {};
            const trackId = params.trackId ?? params.trackID ?? params.id ?? 0;
            setTriggerListeningAudio(trackId);
            break;
          }
          default:
            console.warn('Unknown AI action type:', action);
        }
      } catch (err) {
        console.error(`Failed to execute AI action ${action.type}:`, err);
      }
    }
  };

  return { executeActions };
}
