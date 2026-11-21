import prisma from "./config/db.js";


export const questionStoreController = async (req,res) =>{
    try{
        const {db_name,title,description,difficulty,explanation,hints,rating,time_limit_ms,memory_limit_ms,practice_db_id,reference_query,evalutaion_type,expected_columns} = req.body;
        if(!id || !db_name || !title || !description || !difficulty || !explanation || !hints || !rating || !time_limit_ms || !memory_limit_ms || !practice_db_id){
            return res.status(400).json({ message: "Missing required fields" });
        }
        const titleExists = await prisma.Questions.findUnique({
            where:{
                title: title
            }
        })
        if(titleExists){
            return res.status(400).json({ message: "Question with this title already exists" });
        }
        const newQuestion = await prisma.Questions.create({
            data:{
                title:title,
                practice_db_id:practice_db_id,
                description:description,
                difficulty:difficulty,
                rating:rating,
                explanation:explanation,
                hints:hints,
                time_limit_ms:time_limit_ms,
                memory_limit_ms:memory_limit_ms,
                evaluation_type:evalutaion_type,
                reference_query:reference_query,
                expected_columns:expected_columns
            }
        })
        if(newQuestion){
            return res.status(201).json({ message: "Question stored successfully", question: newQuestion });
        }
    }catch(err){
        return res.status(500).json({ message: "Error retrieving question store", error: err.message });
    }
}
export const submissionStoreController = async(req,res) =>{
    try{
        const {user_id,question_id,submitted_query,output,status,duration,time_taken_ms,memory_used_kb,error_message} = req.body;
        if(!user_id || !question_id || !submitted_query || !output || !status || !duration || !time_taken_ms || !memory_used_kb){
            return res.status(400).json({ message: "Missing required fields" });
        }
        const newSubmission = await prisma.Submissions.create({
            data:{
                user_id:user_id,
                question_id:question_id,
                submitted_query:submitted_query,
                output:output,
                status:status,
                duration:duration,
                time_taken_ms:time_taken_ms,
                memory_used_kb:memory_used_kb,
                error_message:error_message
            }
        })
        if(newSubmission){
            return res.status(201).json({ message: "Submission stored successfully", submission: newSubmission });
        }
    }catch(err){
        return res.status(500).json({ message: "Error retrieving submission store", error: err.message });
    }
}

