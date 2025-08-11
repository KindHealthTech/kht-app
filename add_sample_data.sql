-- Insert sample breathing exercises
INSERT INTO breathing_exercises (name, description, duration, inhale_time, hold_time, exhale_time, cycles, difficulty, category, is_active)
VALUES 
  ('4-7-8 Breathing', 'A calming technique that helps reduce anxiety and promote sleep', '240', '4', '7', '8', '4', 'beginner', 'relaxation', true),
  ('Box Breathing', 'Equal breathing pattern used by Navy SEALs for focus and calm', '300', '4', '4', '4', '5', 'intermediate', 'focus', true),
  ('Triangle Breathing', 'Simple 3-count breathing for quick stress relief', '180', '3', '3', '3', '6', 'beginner', 'stress-relief', true),
  ('Power Breathing', 'Energizing breath work for motivation and alertness', '360', '6', '2', '4', '6', 'advanced', 'energy', true),
  ('Deep Belly Breathing', 'Diaphragmatic breathing for deep relaxation', '420', '5', '5', '5', '7', 'beginner', 'relaxation', true);

-- Insert sample wellness resources
INSERT INTO wellness_resources (title, description, content, category, resource_type, tags, difficulty, duration, author, is_published, view_count, rating)
VALUES 
  ('Understanding Anxiety', 'Learn the basics of anxiety and how it affects your daily life', 'Anxiety is a natural response to stress...', 'anxiety', 'article', '["basics", "understanding", "education"]', 'beginner', '5 minutes', 'Dr. Sarah Johnson', true, '0', '4.5'),
  ('5-Minute Mindfulness Exercise', 'Quick mindfulness practice for busy schedules', 'Find a comfortable position and begin by...', 'mindfulness', 'exercise', '["mindfulness", "quick", "practice"]', 'beginner', '5 minutes', 'Mindfulness Center', true, '0', '4.8'),
  ('Stress Management Strategies', 'Comprehensive guide to managing stress effectively', 'Stress is an inevitable part of life...', 'stress', 'article', '["stress", "management", "coping"]', 'intermediate', '10 minutes', 'Dr. Michael Chen', true, '0', '4.3'),
  ('Sleep Hygiene Checklist', 'Essential habits for better sleep quality', 'Good sleep starts with good habits...', 'sleep', 'tool', '["sleep", "hygiene", "checklist"]', 'beginner', '3 minutes', 'Sleep Foundation', true, '0', '4.7'),
  ('Gratitude Journaling Guide', 'How to start and maintain a gratitude practice', 'Gratitude journaling is a powerful tool...', 'gratitude', 'exercise', '["gratitude", "journaling", "positivity"]', 'beginner', '7 minutes', 'Wellness Institute', true, '0', '4.6');
