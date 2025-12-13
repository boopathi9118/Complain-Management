const express = require('express');
const aiService = require('../services/aiService');
const { auth, teacherAuth } = require('../middleware/auth');

const router = express.Router();

// Analyze text for sentiment and category
router.post('/analyze', auth, async (req, res) => {
  try {
    const { text } = req.body;

    if (!text || !text.trim()) {
      return res.status(400).json({ message: 'Text is required' });
    }

    console.log('Starting AI analysis for text:', text.substring(0, 100));

    // First get sentiment analysis, then use it for priority score
    const sentimentAnalysis = await aiService.analyzeSentiment(text);
    console.log('Sentiment analysis result:', sentimentAnalysis);

    // Run category and priority in parallel, using sentiment from above
    const [category, priorityScore] = await Promise.all([
      aiService.categorizeComplaint(text),
      aiService.calculatePriorityScore(text, '', sentimentAnalysis.sentiment)
    ]);

    console.log('Category:', category, 'Priority Score:', priorityScore);

    res.json({
      category: category || 'Other',
      sentiment: sentimentAnalysis.sentiment || 'Neutral',
      sentimentScore: sentimentAnalysis.score || 0,
      priorityScore: priorityScore || 50
    });
  } catch (error) {
    console.error('AI analysis error:', error);
    console.error('Error stack:', error.stack);
    res.status(500).json({ 
      message: error.message || 'Failed to analyze text',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Generate response for complaint
router.post('/generate-response', auth, teacherAuth, async (req, res) => {
  try {
    const { description, category, sentiment } = req.body;

    if (!description) {
      return res.status(400).json({ message: 'Description is required' });
    }

    const suggestedResponse = await aiService.generateResponse(
      description,
      category || 'Other',
      sentiment || 'Neutral'
    );

    res.json({ suggestedResponse });
  } catch (error) {
    console.error('Generate response error:', error);
    res.status(500).json({ message: 'Failed to generate response' });
  }
});

// Get AI insights for multiple complaints
router.post('/insights', auth, teacherAuth, async (req, res) => {
  try {
    const { complaints } = req.body;

    if (!complaints || !Array.isArray(complaints)) {
      return res.status(400).json({ message: 'Complaints array is required' });
    }

    const insights = await aiService.generateInsights(complaints);

    res.json(insights);
  } catch (error) {
    console.error('AI insights error:', error);
    res.status(500).json({ message: 'Failed to generate insights' });
  }
});

module.exports = router;

