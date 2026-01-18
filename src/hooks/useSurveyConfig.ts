import { useState, useEffect } from 'react';
import firestore from '@react-native-firebase/firestore';
import { SurveyConfig } from '../types/SurveyTypes';

/**
 * 1minpoll - Real-time Survey Configuration Hook
 * Project: minpoll (1minpoll)
 */

interface UseSurveyConfigResult {
  config: SurveyConfig | null;
  loading: boolean;
  error: Error | null;
}

const useSurveyConfig = (surveyId: string): UseSurveyConfigResult => {
  const [config, setConfig] = useState<SurveyConfig | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    if (!surveyId) {
      setLoading(false);
      return;
    }

    // Path structure follows RULE 1: /artifacts/{appId}/public/data/{collectionName}/{docId}
    const appId = 'minpoll'; // Branding: 1minpoll
    const subscriber = firestore()
      .collection('artifacts')
      .doc(appId)
      .collection('public')
      .doc('data')
      .collection('survey_configs')
      .doc(surveyId)
      .onSnapshot(
        (documentSnapshot) => {
          if (documentSnapshot.exists) {
            setConfig(documentSnapshot.data() as SurveyConfig);
          } else {
            setError(new Error(`Survey config [${surveyId}] not found.`));
          }
          setLoading(false);
        },
        (err) => {
          console.error(`[useSurveyConfig] Firestore Error:`, err);
          setError(err);
          setLoading(false);
        }
      );

    // Unsubscribe on unmount
    return () => subscriber();
  }, [surveyId]);

  return { config, loading, error };
};

export default useSurveyConfig;

