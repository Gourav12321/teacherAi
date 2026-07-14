import { getOrCreateProfile, createProfileFromBook } from "../services/teacherService.js";
import { saveDocumentChunks, getMaterialsList } from "../services/chromaService.js";





/**
 * Retrieves the user's current progress profile.
 */
export async function getProfile(req, res) {
  try {
    const { subject } = req.params;
    const userId = req.user.id;

    if (!subject) {
      return res.status(400).json({ error: "subject parameter is required" });
    }

    const profile = await getOrCreateProfile(userId, subject);

    // Convert map to array for easier consumption on React frontend dashboard charts
    const topicsArray = [];
    if (profile.topics) {
      for (const [topicName, topicData] of profile.topics.entries()) {
        topicsArray.push({
          topic: topicName,
          masteryScore: topicData.masteryScore,
          lastStyle: topicData.lastStyle,
          attempts: topicData.attempts,
          lastAskedAt: topicData.lastAskedAt
        });
      }
    }

    // Sort by last asked time (descending)
    topicsArray.sort((a, b) => new Date(b.lastAskedAt) - new Date(a.lastAskedAt));

    return res.json({
      userId: profile.userId,
      subject: profile.subject,
      learningStyle: profile.learningStyle,
      weakAreas: profile.weakAreas,
      activeChapterId: profile.activeChapterId,
      syllabus: profile.syllabus || [],
      topics: topicsArray
    });
  } catch (error) {
    console.error("Error fetching profile:", error.message);
    return res.status(500).json({ error: "Failed to retrieve student profile" });
  }
}

/**
 * Manually updates the student's preferred learning style.
 */
export async function updateLearningStyle(req, res) {
  try {
    const { subject } = req.params;
    const userId = req.user.id;
    const { learningStyle } = req.body;

    const validStyles = ["visual", "example-based", "step-by-step", "analogy-based"];
    if (!learningStyle || !validStyles.includes(learningStyle)) {
      return res.status(400).json({ error: `learningStyle must be one of: ${validStyles.join(", ")}` });
    }

    const profile = await getOrCreateProfile(userId, subject);
    profile.learningStyle = learningStyle;
    await profile.save();

    return res.json({ 
      status: "success", 
      message: `Preferred learning style updated to ${learningStyle}`,
      learningStyle: profile.learningStyle 
    });
  } catch (error) {
    console.error("Error updating learning style:", error.message);
    return res.status(500).json({ error: "Failed to update learning style preference" });
  }
}

/**
 * Manually switches the current active syllabus chapter.
 */
export async function updateActiveChapter(req, res) {
  try {
    const { subject } = req.params;
    const userId = req.user.id;
    const { activeChapterId } = req.body;

    const profile = await getOrCreateProfile(userId, subject);

    // Verify chapter exists in the roadmap
    const chapter = profile.syllabus.find((c) => c.id === activeChapterId);
    if (!chapter) {
      return res.status(400).json({ error: "Chapter ID not found in syllabus" });
    }

    profile.activeChapterId = activeChapterId;
    if (chapter.status === "locked") {
      chapter.status = "active";
    }

    await profile.save();
    return res.json({ 
      status: "success", 
      activeChapterId: profile.activeChapterId, 
      syllabus: profile.syllabus 
    });
  } catch (error) {
    console.error("Error updating active chapter:", error.message);
    return res.status(500).json({ error: "Failed to switch active chapter" });
  }
}

/**
 * Dynamically creates a course syllabus for any custom subject.
 */
export async function createCourse(req, res) {
  try {
    const userId = req.user.id;
    const { subject } = req.body;

    if (!subject) {
      return res.status(400).json({ error: "Subject parameter is required to initialize a course" });
    }

    // getOrCreateProfile will automatically trigger syllabus roadmap generation!
    const profile = await getOrCreateProfile(userId, subject);

    return res.status(201).json({
      status: "success",
      userId: profile.userId,
      subject: profile.subject,
      activeChapterId: profile.activeChapterId,
      learningStyle: profile.learningStyle,
      syllabus: profile.syllabus
    });
  } catch (error) {
    console.error("Error generating dynamic course:", error.message);
    return res.status(500).json({ error: "Failed to dynamically create course" });
  }
}

/**
 * Parses uploaded notes/PDF materials and stores them in vector storage for RAG context.
 */
export async function uploadMaterial(req, res) {
  try {
    const { subject } = req.params;
    const userId = req.user.id;
    const { fileName, textContent, base64Content } = req.body;

    if (!fileName) {
      return res.status(400).json({ error: "fileName parameter is required" });
    }

    let parsedText = "";

    // 1. Process base64 content (PDF)
    if (base64Content) {
      console.log(`[Uploader Controller] Decoding base64 PDF: ${fileName}...`);
      const buffer = Buffer.from(base64Content, "base64");
      
      const { PDFParse } = await import("pdf-parse");
      const parser = new PDFParse({ data: buffer });
      const pdfData = await parser.getText();
      parsedText = pdfData.text || "";
      await parser.destroy();
      console.log(`[Uploader Controller] Extracted ${parsedText.length} characters of text from PDF.`);
    } 
    // 2. Process plain text content (TXT, MD)
    else if (textContent) {
      parsedText = textContent;
    } else {
      return res.status(400).json({ error: "Either textContent or base64Content is required" });
    }

    if (!parsedText || parsedText.trim().length === 0) {
      return res.status(400).json({ error: "Failed to extract readable text from document" });
    }

    // 3. Save chunks into Vector Database RAG index
    console.log(`[Uploader Controller] Initializing chunk generation for RAG query context...`);
    const chunkCount = await saveDocumentChunks({
      userId,
      subject,
      documentName: fileName,
      textContent: parsedText
    });

    return res.status(200).json({
      status: "success",
      message: `Document "${fileName}" processed successfully into ${chunkCount} RAG memory fragments.`,
      chunks: chunkCount
    });
  } catch (error) {
    console.error("Error processing document upload:", error.stack || error.message);
    return res.status(500).json({ error: "Failed to process and index document. Make sure the file is valid." });
  }
}

/**
 * Retrieves the list of uploaded reference materials (RAG) for the active user/subject.
 */
export async function getMaterials(req, res) {
  try {
    const { subject } = req.params;
    const userId = req.user.id;
    const materials = await getMaterialsList({ userId, subject });
    return res.status(200).json({ status: "success", materials });
  } catch (error) {
    console.error("Error fetching materials list:", error.message);
    return res.status(500).json({ error: "Failed to fetch materials list" });
  }
}

/**
 * Creates a brand new course and student progress profile from an uploaded textbook file.
 * Automatically extracts chapters and topics, saves the profile, and embeds content for RAG queries.
 */
export async function createCourseFromFile(req, res) {
  try {
    const userId = req.user.id;
    const { subject, fileName, textContent, base64Content } = req.body;

    if (!subject || !fileName) {
      return res.status(400).json({ error: "subject and fileName parameters are required" });
    }

    let parsedText = "";

    // 1. Process base64 content (PDF)
    if (base64Content) {
      console.log(`[Book-to-Course] Decoding base64 PDF: ${fileName}...`);
      const buffer = Buffer.from(base64Content, "base64");
      
      const { PDFParse } = await import("pdf-parse");
      const parser = new PDFParse({ data: buffer });
      const pdfData = await parser.getText();
      parsedText = pdfData.text || "";
      await parser.destroy();
      console.log(`[Book-to-Course] Extracted ${parsedText.length} characters of text from PDF.`);
    } 
    // 2. Process plain text content (TXT, MD)
    else if (textContent) {
      parsedText = textContent;
    } else {
      return res.status(400).json({ error: "Either textContent or base64Content is required" });
    }

    if (!parsedText || parsedText.trim().length === 0) {
      return res.status(400).json({ error: "Failed to extract readable text from document" });
    }

    // 3. Create course and dynamic syllabus
    console.log(`[Book-to-Course] Extracting syllabus and creating profile for "${subject}"...`);
    const profile = await createProfileFromBook(userId, subject, parsedText);

    // 4. Index book's chunks for RAG context
    console.log(`[Book-to-Course] Indexing document chunks in vector DB under subject "${subject}"...`);
    await saveDocumentChunks({
      userId,
      subject,
      documentName: fileName,
      textContent: parsedText
    });

    return res.status(201).json({
      status: "success",
      message: `Course "${subject}" created from book "${fileName}" successfully. Syllabus compiled and indexed.`,
      userId: profile.userId,
      subject: profile.subject,
      activeChapterId: profile.activeChapterId,
      learningStyle: profile.learningStyle,
      syllabus: profile.syllabus
    });
  } catch (error) {
    console.error("Error creating course from book:", error.stack || error.message);
    return res.status(500).json({ error: "Failed to create course from book: " + error.message });
  }
}



