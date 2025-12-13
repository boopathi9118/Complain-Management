const { GoogleGenerativeAI } = require('@google/generative-ai');

class AIService {
  constructor() {
    this.apiKey = process.env.GEMINI_API_KEY;
    this.genAI = this.apiKey ? new GoogleGenerativeAI(this.apiKey) : null;
    // Use a valid model name - gemini-pro or gemini-1.5-flash
    this.model = this.genAI ? this.genAI.getGenerativeModel({ model: 'gemini-pro' }) : null;
  }

  async categorizeComplaint(description) {
    try {
      if (!this.model) {
        console.log('Gemini API not configured, using default category');
        return 'Other';
      }

      const prompt = `
        Analyze the following college complaint description and categorize it into one of these categories:
        - Academic Issues
        - Infrastructure
        - Faculty Concerns
        - Administrative
        - Hostel/Facilities
        - Examination
        - Library Services
        - Cafeteria
        - Transport
        - Other

        Complaint: "${description}"

        Respond with only the category name.
      `;

      const result = await this.model.generateContent(prompt);
      const response = await result.response;
      const category = response.text().trim();

      return this.validateCategory(category);
    } catch (error) {
      console.error('Error categorizing complaint:', error);
      return 'Other';
    }
  }

  async analyzeSentiment(description) {
    try {
      if (!this.model) {
        console.log('Gemini API not configured, using default sentiment');
        return { sentiment: 'Neutral', score: 0 };
      }

      const prompt = `You are an expert sentiment analyzer. Analyze the emotional tone and sentiment of this student complaint text.

Complaint text: "${description}"

Analyze the sentiment based on:
- Positive: The student expresses satisfaction, appreciation, or positive feedback
- Neutral: The student states facts without strong emotion, or is matter-of-fact
- Negative: The student expresses dissatisfaction, frustration, or concern
- Angry: The student expresses strong anger, outrage, uses harsh language, or shows extreme frustration

Look for emotional indicators:
- Positive: words like "thank you", "appreciate", "good", "helpful", "satisfied"
- Neutral: factual statements, questions, or balanced language
- Negative: words like "disappointed", "concerned", "unhappy", "problem", "issue", "worried"
- Angry: words like "angry", "furious", "outraged", "terrible", "awful", "unacceptable", "demand", "must", exclamation marks, caps

Calculate a sentiment score:
- Positive: 0.3 to 1.0
- Neutral: -0.2 to 0.2
- Negative: -0.3 to -0.7
- Angry: -0.8 to -1.0

IMPORTANT: You must respond ONLY with valid JSON in this exact format (no markdown, no code blocks, no explanations):
{"sentiment": "Positive|Neutral|Negative|Angry", "score": number}

Example responses:
{"sentiment": "Negative", "score": -0.5}
{"sentiment": "Angry", "score": -0.9}
{"sentiment": "Neutral", "score": 0.1}
{"sentiment": "Positive", "score": 0.6}

Now analyze the complaint and respond with ONLY the JSON:`;

      const result = await this.model.generateContent(prompt);
      const response = await result.response;
      let text = response.text().trim();
      
      console.log('Raw AI sentiment response:', text);
      
      // Clean up JSON if it's wrapped in markdown code blocks
      if (text.includes('```json')) {
        text = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      } else if (text.includes('```')) {
        text = text.replace(/```\n?/g, '').trim();
      }
      
      // Remove any leading/trailing whitespace or newlines
      text = text.trim();

      let analysis;
      try {
        analysis = JSON.parse(text);
      } catch (parseError) {
        console.error('Failed to parse sentiment JSON, trying to extract manually:', text);
        // Try to extract sentiment from text with multiple patterns
        const sentimentMatch = 
          text.match(/"sentiment"\s*:\s*"([^"]+)"/i) || 
          text.match(/sentiment["\s:]+"([^"]+)"/i) ||
          text.match(/sentiment["\s:]+([A-Za-z]+)/i) ||
          text.match(/(Positive|Neutral|Negative|Angry)/i);
        
        const scoreMatch = 
          text.match(/"score"\s*:\s*([-\d.]+)/i) || 
          text.match(/score["\s:]+([-\d.]+)/i) ||
          text.match(/[-]?\d+\.?\d*/);
        
        const detectedSentiment = sentimentMatch ? sentimentMatch[1] : null;
        const detectedScore = scoreMatch ? parseFloat(scoreMatch[1]) : null;
        
        console.log('Extracted sentiment:', detectedSentiment, 'score:', detectedScore);
        
        // If we can't extract, analyze based on keywords in description
        if (!detectedSentiment) {
          const lowerDesc = description.toLowerCase();
          if (lowerDesc.match(/\b(angry|furious|outraged|terrible|awful|unacceptable|horrible|disgusted|hate)\b/)) {
            analysis = { sentiment: 'Angry', score: -0.9 };
          } else if (lowerDesc.match(/\b(disappointed|frustrated|concerned|unhappy|worried|problem|issue|bad|poor)\b/)) {
            analysis = { sentiment: 'Negative', score: -0.5 };
          } else if (lowerDesc.match(/\b(thank|appreciate|good|helpful|satisfied|pleased|happy|great)\b/)) {
            analysis = { sentiment: 'Positive', score: 0.5 };
          } else {
            analysis = { sentiment: 'Neutral', score: 0 };
          }
        } else {
          analysis = {
            sentiment: detectedSentiment,
            score: detectedScore !== null ? detectedScore : 0
          };
        }
      }

      const validatedSentiment = this.validateSentiment(analysis.sentiment || 'Neutral');
      const validatedScore = Math.max(-1, Math.min(1, parseFloat(analysis.score) || 0));
      
      // If sentiment is Neutral but score suggests otherwise, adjust sentiment
      let finalSentiment = validatedSentiment;
      if (validatedSentiment === 'Neutral' && Math.abs(validatedScore) > 0.3) {
        if (validatedScore > 0.3) {
          finalSentiment = 'Positive';
        } else if (validatedScore < -0.7) {
          finalSentiment = 'Angry';
        } else if (validatedScore < -0.3) {
          finalSentiment = 'Negative';
        }
      }
      
      console.log('Final sentiment analysis:', { sentiment: finalSentiment, score: validatedScore });

      return {
        sentiment: finalSentiment,
        score: validatedScore
      };
    } catch (error) {
      console.error('Error analyzing sentiment:', error.message);
      console.error('Error stack:', error.stack);
      
      // Fallback: analyze based on keywords
      try {
        const lowerDesc = description.toLowerCase();
        if (lowerDesc.match(/\b(angry|furious|outraged|terrible|awful|unacceptable|horrible|disgusted|hate)\b/)) {
          return { sentiment: 'Angry', score: -0.9 };
        } else if (lowerDesc.match(/\b(disappointed|frustrated|concerned|unhappy|worried|problem|issue|bad|poor)\b/)) {
          return { sentiment: 'Negative', score: -0.5 };
        } else if (lowerDesc.match(/\b(thank|appreciate|good|helpful|satisfied|pleased|happy|great)\b/)) {
          return { sentiment: 'Positive', score: 0.5 };
        }
      } catch (fallbackError) {
        console.error('Fallback analysis also failed:', fallbackError);
      }
      
      return { sentiment: 'Neutral', score: 0 };
    }
  }

  async calculatePriorityScore(description, category, sentiment) {
    try {
      if (!this.model) {
        console.log('Gemini API not configured, using default priority score');
        return 50;
      }

      const prompt = `
        Calculate a priority score (0-100) for this complaint based on:
        - Description urgency: "${description}"
        - Category: "${category}"
        - Sentiment: "${sentiment}"

        Consider factors like:
        - Urgency keywords (urgent, critical, emergency, asap)
        - Business impact (billing, service disruption)
        - Customer emotion (angry, frustrated)
        - Time sensitivity

        Respond with only the numeric score (0-100).
      `;

      const result = await this.model.generateContent(prompt);
      const response = await result.response;
      const score = parseInt(response.text().trim());

      return Math.max(0, Math.min(100, score || 50));
    } catch (error) {
      console.error('Error calculating priority:', error);
      return 50;
    }
  }

  async generateResponse(complaintDescription, category, sentiment) {
    try {
      if (!this.model) {
        console.log('Gemini API not configured, using default response');
        return "Thank you for bringing this to our attention. We understand your concern and are committed to resolving this issue promptly. Our team will review your complaint and get back to you with an update soon.";
      }

      const prompt = `
        Generate a professional, empathetic response for this customer complaint:
        
        Complaint: "${complaintDescription}"
        Category: "${category}"
        Sentiment: "${sentiment}"

        Guidelines:
        - Be empathetic and understanding
        - Acknowledge the issue
        - Provide reassurance
        - Keep it professional but warm
        - Don't make promises you can't keep
        - Keep response under 150 words

        Generate a response that a customer service representative can send.
      `;

      const result = await this.model.generateContent(prompt);
      const response = await result.response;
      return response.text().trim();
    } catch (error) {
      console.error('Error generating response:', error);
      return "Thank you for bringing this to our attention. We understand your concern and are committed to resolving this issue promptly. Our team will review your complaint and get back to you with an update soon.";
    }
  }

  async generateInsights(complaints) {
    try {
      if (!this.model) {
        console.log('Gemini API not configured, using default insights');
        return {
          keyIssues: ['Service delays', 'Communication gaps', 'Technical issues'],
          urgencyFactors: ['Customer frustration', 'Business impact'],
          suggestions: ['Improve response times', 'Enhance communication', 'Technical training']
        };
      }

      if (!complaints || complaints.length === 0) {
        return {
          keyIssues: ['No complaints to analyze'],
          urgencyFactors: ['No data available'],
          suggestions: ['Wait for more complaint data']
        };
      }

      const complaintsSummary = complaints.map(c => ({
        category: c.category,
        sentiment: c.sentiment,
        description: c.description ? c.description.substring(0, 100) : 'No description'
      }));

      const prompt = `
        Analyze these complaints and provide insights:
        ${JSON.stringify(complaintsSummary, null, 2)}

        Provide:
        1. Top 3 key issues
        2. Common urgency factors
        3. Suggested improvements

        Respond in JSON format:
        {
          "keyIssues": ["issue1", "issue2", "issue3"],
          "urgencyFactors": ["factor1", "factor2"],
          "suggestions": ["suggestion1", "suggestion2"]
        }
      `;

      const result = await this.model.generateContent(prompt);
      const response = await result.response;
      const text = response.text().trim();
      
      // Try to parse JSON, handle cases where response might have markdown code blocks
      let jsonText = text;
      if (text.startsWith('```json')) {
        jsonText = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      } else if (text.startsWith('```')) {
        jsonText = text.replace(/```\n?/g, '').trim();
      }
      
      return JSON.parse(jsonText);
    } catch (error) {
      console.error('Error generating insights:', error.message);
      // Return default insights instead of crashing
      return {
        keyIssues: ['Service delays', 'Communication gaps', 'Technical issues'],
        urgencyFactors: ['Customer frustration', 'Business impact'],
        suggestions: ['Improve response times', 'Enhance communication', 'Technical training']
      };
    }
  }

  validateCategory(category) {
    const validCategories = ['Academic Issues', 'Infrastructure', 'Faculty Concerns', 'Administrative', 'Hostel/Facilities', 'Examination', 'Library Services', 'Cafeteria', 'Transport', 'Other'];
    return validCategories.includes(category) ? category : 'Other';
  }

  validateSentiment(sentiment) {
    const validSentiments = ['Positive', 'Neutral', 'Negative', 'Angry'];
    return validSentiments.includes(sentiment) ? sentiment : 'Neutral';
  }
}

module.exports = new AIService();

