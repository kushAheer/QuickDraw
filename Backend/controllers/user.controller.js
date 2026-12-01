import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import prisma from "../config/db.js";

const JWT_SECRET = process.env.JWT_SECRET || "quickdraw_dev_secret";

const toSafeUser = (user) => {
    const { password_hash: _removed, ...safeUser } = user;
    return safeUser;
};

const signToken = (user) =>
    jwt.sign(
        { user_id: user.user_id, username: user.username },
        JWT_SECRET,
        { expiresIn: "7d" }
    );

export const register = async (req, res) => {
    try {
        const {
            username,
            full_name,
            email,
            password,
            mobile_number,
            bio,
            profile_image_url,
            profile_image,
        } = req.body ?? {};

        if (!username || !full_name || !email || !password) {
            return res.status(400).json({ message: "username, full_name, email, and password are required" });
        }

        const normalizedEmail = email.trim().toLowerCase();
        const normalizedUsername = username.trim();

        const existingUser = await prisma.user.findFirst({
            where: {
                OR: [{ email: normalizedEmail }, { username: normalizedUsername }],
            },
        });

        if (existingUser) {
            return res.status(409).json({ message: "User with this email or username already exists" });
        }

        const password_hash = await bcrypt.hash(password, 10);

        const user = await prisma.user.create({
            data: {
                username: normalizedUsername,
                full_name: full_name.trim(),
                email: normalizedEmail,
                password_hash,
                mobile_number: mobile_number || null,
                bio: bio || null,
                profile_image_url: profile_image_url ?? profile_image ?? null,
            },
        });

        const token = signToken(user);

        return res.status(201).json({
            message: "User registered successfully",
            user: toSafeUser(user),
            token,
        });
    } catch (err) {
        return res.status(500).json({ message: "Error registering user", error: err.message });
    }
};

export const login = async (req, res) => {
    try {
        const { email, username, password } = req.body ?? {};

        if ((!email && !username) || !password) {
            return res.status(400).json({ message: "email (or username) and password are required" });
        }

        const user = await prisma.user.findFirst({
            where: email
                ? { email: email.trim().toLowerCase() }
                : { username: username.trim() },
        });

        if (!user) {
            return res.status(401).json({ message: "Invalid credentials" });
        }

        if (!user.is_active) {
            return res.status(403).json({ message: "Account is deactivated" });
        }

        const isMatch = await bcrypt.compare(password, user.password_hash);
        if (!isMatch) {
            return res.status(401).json({ message: "Invalid credentials" });
        }

        const token = signToken(user);

        return res.status(200).json({
            message: "Login successful",
            user: toSafeUser(user),
            token,
        });
    } catch (err) {
        return res.status(500).json({ message: "Error logging in", error: err.message });
    }
};
