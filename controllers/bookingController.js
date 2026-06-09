import Booking from "../models/Booking.js"
import Car from "../models/Car.js";

/* 
    
const checkAvailability = async (car, pickupDate, returnDate) => {
    const bookings = await Booking.find({
        car,
        pickupDate: {$lte: returnDate},
        returnDate: {$gte: pickupDate},
    })
    return bookings.length === 0;
}


export const checkAvailabilityOfCar = async (req, res) => {
    try {
        const {location, pickupDate, returnDate} = req.body
        //fetch all of available cars
        const cars = await Car.find({ location, isAvailable: true })

        //check date range on available cars using promise
        const availableCarsPromises = cars.map(async (car) => {
            const available = await checkAvailability(car._id, pickupDate, returnDate)
            return {...car._doc, isAvailable: available}
        })

        let availableCars = await Promise.all(availableCarsPromises);
        availableCars = availableCars.filter(car => car.isAvailable === true)

        res.json({ success: true, availableCars})
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message })
    }
}

//api to create booking
export const createBooking = async (req, res) => {
    try {
        const {_id} = req.user;
        const {car, pickupDate, returnDate} = req.body;

        const isAvailable = await checkAvailability(car, pickupDate, returnDate)
        if(!isAvailable){
            return res.json({success: false, message: "Car is not available"})
        }
        const carData = await Car.findById(car)

        //calculate price based on date gap
        const picked = new Date(pickupDate);
        const returned = new Date(returnDate);
        const noOfDays = Math.ceil((returned - picked) / (1000 * 60 * 60 * 24));
        const price = carData.pricePerDay * noOfDays;

        await Booking.create({ car, owner: carData.owner, user: _id, pickupDate, returnDate, price})

        res.json({ success: true, message: "Booking Successfully Created"})
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message })
    }
}

*/

const checkAvailability = async (car, pickupDate, returnDate) => {
    const start = new Date(pickupDate);
    const end = new Date(returnDate);
    const bookings = await Booking.find({
        car,
        pickupDate: { $lte: end },
        returnDate: { $gte: start },
    });
    return bookings.length === 0;
}

export const checkAvailabilityOfCar = async (req, res) => {
    try {
        const { location, pickupDate, returnDate } = req.body;
        const cars = await Car.find({ location, isAvailable: true });

        const availableCarsPromises = cars.map(async (car) => {
            const available = await checkAvailability(car._id, pickupDate, returnDate);
            return { ...car._doc, isAvailable: available };
        });

        let availableCars = await Promise.all(availableCarsPromises);
        availableCars = availableCars.filter(car => car.isAvailable === true);

        res.json({ success: true, availableCars });
    } catch (error) {
        console.log(error.message);
        res.status(500).json({ success: false, message: error.message });
    }
}

export const createBooking = async (req, res) => {
    try {
        const { _id } = req.user;
        const { car, pickupDate, returnDate } = req.body;

        // Validasi tanggal tidak boleh kosong
        if (!pickupDate || !returnDate) {
            return res.json({ success: false, message: "Pickup and return dates are required" });
        }

        const isAvailable = await checkAvailability(car, pickupDate, returnDate);
        if (!isAvailable) {
            return res.json({ success: false, message: "Car is not available" });
        }

        const carData = await Car.findById(car);
        if (!carData) {
            return res.json({ success: false, message: "Car not found" });
        }

        const picked = new Date(pickupDate);
        const returned = new Date(returnDate);
        const noOfDays = Math.ceil((returned - picked) / (1000 * 60 * 60 * 24));
        if (noOfDays <= 0) {
            return res.json({ success: false, message: "Return date must be after pickup date" });
        }
        const price = carData.pricePerDay * noOfDays;

        // Simpan dengan konversi Date eksplisit
        await Booking.create({
            car,
            owner: carData.owner,
            user: _id,
            pickupDate: new Date(pickupDate),
            returnDate: new Date(returnDate),
            price
        });

        res.json({ success: true, message: "Booking Successfully Created" });
    } catch (error) {
        console.log(error.message);
        res.status(500).json({ success: false, message: error.message });
    }
}

//api to list user bookings
export const getUserBookings = async (req, res) => {
    try {
        const {_id} = req.user;
        const bookings = await Booking.find({ user: _id }).populate("car").sort({
            createdAt: -1
        })
        res.json({ success: true, bookings})
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message })
    }
}

//api to get owner bookings
export const getOwnerBookings = async (req, res) => {
    try {
        if(req.user.role !== 'owner'){
            return res.json({ success: false, message: "Unauthorized"})
        }
        const bookings = await Booking.find({owner: req.user._id })
        .populate('car')
        .populate('user', '-password')
        .sort({createdAt: -1})
        res.json({ success: true, bookings})
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: error.message })
    }
}

//api to change booking status
export const changeBookingStatus = async(req, res) => {
    try {
        const {_id} = req.user;
        const {bookingId, status} = req.body

        const booking = await Booking.findById(bookingId)

        if(booking.owner.toString() !== _id.toString()){
            return res.json({ success: false, message: "Unauthorized"})
        }

        booking.status = status;
        await booking.save();

        res.json({ success: true, message: "Successfully Updated"})
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: error.message })
    }
}