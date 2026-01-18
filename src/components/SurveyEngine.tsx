import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  ActivityIndicator,
  Alert,
  Platform,
  ScrollView
} from 'react-native';
import firestore from '@react-native-firebase/firestore';
import auth from '@react-native-firebase/auth';
import useSurveyConfig from '../hooks/useSurveyConfig';
import { SurveyStep, SurveyResponse } from '../types/SurveyTypes';

/**
 * 1minpoll - Survey Rendering & Submission Engine
 * Project: minpoll (1minpoll)
 */

interface SurveyEngineProps {
  surveyId: string;
  onComplete?: () => void;
}

const SurveyEngine: React.FC<SurveyEngineProps> = ({ surveyId, onComplete }) => {
  const { config, loading, error } = useSurveyConfig(surveyId);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string | number>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const progress = useMemo(() => {
    if (!config) return 0;
    return ((currentIndex + 1) / config.steps.length) * 100;
  }, [currentIndex, config]);

  const handleAnswer = (value: string | number) => {
    if (!config) return;

    const currentStep = config.steps[currentIndex];
    const newAnswers = { ...answers, [currentStep.id]: value };
    setAnswers(newAnswers);

    if (currentIndex < config.steps.length - 1) {
      setCurrentIndex(currentIndex + 1);
    } else {
      submitSurvey(newAnswers);
    }
  };

  const submitSurvey = async (finalData: Record<string, string | number>) => {
    if (!config) return;
    setIsSubmitting(true);

    try {
      const user = auth().currentUser;
      const response: SurveyResponse = {
        surveyId: config.id,
        version: config.version,
        userId: user?.uid || 'anonymous',
        results: finalData,
        timestamp: firestore.FieldValue.serverTimestamp(),
        platform: Platform.OS as 'android' | 'ios',
      };

      // Path structure follows RULE 1
      await firestore()
        .collection('artifacts')
        .doc('minpoll')
        .collection('public')
        .doc('data')
        .collection('survey_responses')
        .add(response);

      Alert.alert("Success", "Your response has been synced with 1minpoll.");
      onComplete?.();
    } catch (err: any) {
      console.error("[SurveyEngine] Submission Error:", err);
      Alert.alert("Submission Failed", err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) return <ActivityIndicator size="large" style={styles.center} />;
  if (error) return <Text style={styles.errorText}>{error.message}</Text>;
  if (!config) return null;

  const activeStep: SurveyStep = config.steps[currentIndex];

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <Text style={styles.brand}>1minpoll</Text>
        <View style={styles.progressBg}>
          <View style={[styles.progressFill, { width: `${progress}%` }]} />
        </View>
        <Text style={styles.stepIndicator}>Step {currentIndex + 1} of {config.steps.length}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.question}>{activeStep.question}</Text>

        {activeStep.type === 'choice' && activeStep.options?.map((opt) => (
          <TouchableOpacity
            key={opt.value}
            style={styles.choiceBtn}
            onPress={() => handleAnswer(opt.value)}
          >
            <Text style={styles.choiceText}>{opt.label}</Text>
          </TouchableOpacity>
        ))}

        {activeStep.type === 'text' && (
          <View>
            <TextInput
              style={styles.textInput}
              placeholder={activeStep.placeholder || "Type your answer..."}
              multiline
              onSubmitEditing={(e) => handleAnswer(e.nativeEvent.text)}
              blurOnSubmit={true}
            />
            <TouchableOpacity
              style={styles.submitBtn}
              onPress={() => handleAnswer(answers[activeStep.id] || '')}
              disabled={isSubmitting}
            >
              <Text style={styles.submitBtnText}>
                {isSubmitting ? "Syncing..." : "Next"}
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center' },
  container: { padding: 20, backgroundColor: '#F8F9FA', flexGrow: 1 },
  header: { marginBottom: 30 },
  brand: { fontSize: 14, fontWeight: '900', color: '#6366F1', letterSpacing: 1, marginBottom: 15 },
  progressBg: { h: 4, backgroundColor: '#E5E7EB', borderRadius: 2, height: 4, overflow: 'hidden' },
  progressFill: { h: '100%', backgroundColor: '#6366F1', height: 4 },
  stepIndicator: { fontSize: 12, color: '#9CA3AF', marginTop: 8, fontWeight: '600' },
  card: { backgroundColor: '#FFFFFF', padding: 25, borderRadius: 24, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 15, elevation: 2 },
  question: { fontSize: 22, fontWeight: '800', color: '#111827', marginBottom: 25, lineHeight: 28 },
  choiceBtn: { backgroundColor: '#F3F4F6', padding: 18, borderRadius: 16, marginBottom: 12, borderWidth: 1, borderColor: '#E5E7EB' },
  choiceText: { fontSize: 16, fontWeight: '600', color: '#374151', textAlign: 'center' },
  textInput: { backgroundColor: '#F9FAFB', borderRadius: 16, padding: 15, minHeight: 120, textAlignVertical: 'top', fontSize: 16, color: '#111827', borderWidth: 1, borderColor: '#E5E7EB', marginBottom: 20 },
  submitBtn: { backgroundColor: '#111827', padding: 18, borderRadius: 16, alignItems: 'center' },
  submitBtnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  errorText: { color: '#EF4444', textAlign: 'center', padding: 20 }
});

export default SurveyEngine;

