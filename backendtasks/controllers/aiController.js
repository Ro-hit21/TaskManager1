const { GoogleGenerativeAI } = require('@google/generative-ai');

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// @desc    Get AI task breakdown suggestions
// @route   POST /api/ai/breakdown
// @access  Private
exports.getTaskBreakdown = async (req, res) => {
  try {
    const { title, description } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Task title is required'
      });
    }

    // Use gemini-2.5-flash (latest model)
    const model = genAI.getGenerativeModel({ 
      model: 'gemini-2.5-flash',
      generationConfig: {
        temperature: 0.7,
        maxOutputTokens: 1000,
      }
    });

    const prompt = `Break down this task into 3-6 actionable subtasks.

Task: ${title}
${description ? `Description: ${description}` : ''}

IMPORTANT: Return ONLY a valid JSON array. Each subtask should be short (max 50 characters).
Format: ["subtask 1", "subtask 2", "subtask 3"]

Example: ["Create guest list", "Book venue", "Send invitations"]

Make subtasks specific and actionable.`;

    const result = await model.generateContent(prompt);
    const response = result.response;
    let text = response.text();

    console.log('AI Raw Response:', text);

    // Clean up response - remove markdown code blocks if present
    text = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();

    // Parse JSON
    let subtasks;
    try {
      subtasks = JSON.parse(text);
    } catch (parseError) {
      console.error('Failed to parse AI response:', text);
      
      // Try to extract array from text
      const arrayMatch = text.match(/\[.*\]/s);
      if (arrayMatch) {
        try {
          subtasks = JSON.parse(arrayMatch[0]);
        } catch (e) {
          console.error('Failed to extract array:', e);
          return res.status(500).json({
            success: false,
            message: 'Failed to parse AI response'
          });
        }
      } else {
        return res.status(500).json({
          success: false,
          message: 'Failed to parse AI response'
        });
      }
    }

    // Validate it's an array
    if (!Array.isArray(subtasks)) {
      return res.status(500).json({
        success: false,
        message: 'Invalid AI response format'
      });
    }

    // Limit to 8 subtasks max
    subtasks = subtasks.slice(0, 8);

    res.status(200).json({
      success: true,
      subtasks: subtasks.map((title, index) => ({
        title,
        position: index
      }))
    });

  } catch (error) {
    console.error('AI breakdown error:', error);
    
    if (error.message && error.message.includes('API key')) {
      return res.status(500).json({
        success: false,
        message: 'Invalid API key. Please check your Gemini API key in .env file'
      });
    }
    
    res.status(500).json({
      success: false,
      message: 'Failed to generate task breakdown: ' + error.message
    });
  }
};