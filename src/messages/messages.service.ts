import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Message, MessageDocument } from './message.schema';

@Injectable()
export class MessagesService {
  constructor(@InjectModel(Message.name) private messageModel: Model<MessageDocument>) { }

  async createMessage(text: string, senderId: string, groupId: string) {
    return this.messageModel.create({ text, senderId, groupId });
  }
  async createPrivateMessage(text: string, senderId: string, receiverId: string) {
    return this.messageModel.create({ text, senderId, receiverId });
  }
  async getPrivateMessages(senderId: string, receiverId: string) {
    return this.messageModel
      .find({
        $or: [
          { senderId, receiverId },
          { senderId: receiverId, receiverId: senderId },
        ],
      })
      .sort({ createdAt: 1 })
      .populate('senderId', 'username')
      .populate('receiverId', 'username');
  }


  async deleteMessage(messageId: string) {
    return this.messageModel.findOneAndDelete({ _id: messageId });
  }

  async findMessageById(messageId: string) {
    return this.messageModel.findById(messageId);
  }

}
