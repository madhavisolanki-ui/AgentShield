from pydantic import BaseModel, EmailStr, Field
from .common import ORMModel
class RegisterRequest(BaseModel): email:EmailStr; full_name:str=Field(min_length=2,max_length=200); password:str=Field(min_length=8,max_length=128); organization_name:str=Field(min_length=2,max_length=200)
class LoginRequest(BaseModel): email:EmailStr; password:str
class UserOut(ORMModel): id:str; email:EmailStr; full_name:str; organization_id:str; is_active:bool
class UserUpdate(BaseModel): full_name:str|None=None
class TokenResponse(BaseModel): access_token:str; token_type:str='bearer'; user:UserOut
