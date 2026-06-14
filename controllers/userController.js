import User from "../models/User.js"
import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import Car from "../models/Car.js"

//generate jwt token
const generateToken = (userId) => {
    const payload = userId;
    return jwt.sign(payload, process.env.JWT_SECRET)
}

//get register user
export const registerUser = async (req, res) => {
    try {
        const {name, email, password} = req.body

        if(!name || !email || !password || password.length < 8){
            return res.json({success: false, message: 'fill all the fields'})
        }

        const userExist = await User.findOne({email})
        if(userExist){
            return res.json({success: false, message: 'User already exists'})
        }

        const hashedPassword = await bcrypt.hash(password, 10)
        const user = await User.create({name, email, password: hashedPassword})
        const token = generateToken(user._id.toString())
        res.json({success: true, token})
    } catch (error) {
        console.log(error.message);
        res.json({success: false, message: error.message})
    }
}

//get user login
export const loginUser = async (req, res) => {
    try {
        const {email, password} = req.body
        const user = await User.findOne({email})
        if(!user) {
            return res.json({success: false, message: "User not found"})
        }
        const isMatch = await bcrypt.compare(password, user.password)
        if(!isMatch){
            return res.json({success: false, message: "Incorrect password"})
        }
        const token = generateToken(user._id.toString())
        res.json({success: true, token})
    } catch (error) {
        console.log(error.message);
        res.json({success: false, message: error.message})
    }
}

//get user data using jwt token
export const getUserData = async (req, res) => {
    try {
        const {user} = req;
        res.json({success: true, user})
    } catch (error) {
        console.log(error.message);
        res.json({success: false, message: error.message})
    }
}

//get all cars for the frontend
export const getCars = async (req, res) => {
    try {
        const cars = await Car.find({isAvailable: true})
        res.json({ success: true, cars})
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message })
    }
}

// search cars with optional filters
export const searchCars = async (req, res) => {
    try {
        const { q, category, year, fuel_type, transmission, location } = req.query
        const filter = { isAvailable: true }

        if (q) {
            filter.$or = [
                { brand: { $regex: q, $options: 'i' } },
                { model: { $regex: q, $options: 'i' } }
            ]
        }
        if (category)    filter.category     = { $regex: `^${category}$`,     $options: 'i' }
        if (year)        filter.year         = Number(year)
        if (location)    filter.location     = { $regex: `^${location}$`,     $options: 'i' }

        // fuel & transmission: accept both Indonesian and English variants stored in DB
        if (fuel_type) {
            const fuelAliases = { solar: 'solar|diesel', listrik: 'listrik|electric', bensin: 'bensin|petrol' }
            const pattern = fuelAliases[fuel_type.toLowerCase()] || fuel_type
            filter.fuel_type = { $regex: pattern, $options: 'i' }
        }
        if (transmission) {
            const transAliases = { otomatis: 'otomatis|automatic', 'semi-otomatis': 'semi-otomatis|semi-automatic' }
            const pattern = transAliases[transmission.toLowerCase()] || transmission
            filter.transmission = { $regex: pattern, $options: 'i' }
        }

        const cars = await Car.find(filter)
        res.json({ success: true, cars })
    } catch (error) {
        console.log(error.message)
        res.status(500).json({ success: false, message: error.message })
    }
}